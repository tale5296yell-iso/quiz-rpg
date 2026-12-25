import { renderToStaticMarkup } from 'react-dom/server'
import { expect, it } from 'vitest'
import artData from '../../data/art.json'
import { ArtCatalogSchema } from '../../data/schema.ts'
import { talkPortraits } from '../../story/deferredPictures.ts'
import lids from '../art/lids.ts'
import { MonsterArt } from './MonsterArt.tsx'

it('戦闘の影は踏み込む絵の枠から独立し、普段の影は絵の枠に残る', () => {
  const draw = (placement: 'battle' | 'normal') =>
    renderToStaticMarkup(
      <MonsterArt
        art={{ emoji: '🍄', image: 'kinokon' }}
        catalog={ArtCatalogSchema.parse(artData)}
        label="キノコン"
        placement={placement}
        pose="lunge"
      />,
    )
  const battle = draw('battle')
  expect(battle.match(/class="monster-art-shadow"/g)).toHaveLength(1)
  expect(battle).toMatch(
    /class="mon-ground".*class="monster-art-shadow".*class="monster-art-frame"/,
  )
  expect(draw('normal')).toMatch(/class="monster-art-frame".*class="monster-art-shadow"/)
})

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

it('全エリアの立ち絵は、通常と会話専用のどちらも閉じ目を1組だけ持つ', () => {
  const catalog = ArtCatalogSchema.parse(artData)
  for (const [image, set] of Object.entries(catalog.monsters)) {
    const portrait = talkPortraits.get(image)
    for (const pose of portrait ? [undefined, portrait] : [undefined]) {
      const key = pose ? `${image}-talk` : image
      const html = renderToStaticMarkup(
        <MonsterArt art={{ image, emoji: '🐻' }} catalog={catalog} label={image} portrait={pose} />,
      )
      expect(html.match(/class="monster-art-blink\b/g), key).toHaveLength(1)
      if (pose ? pose.blink : set.eyes) continue
      const layer = lids[key as keyof typeof lids]
      expect(layer.width / layer.height, key).toBeCloseTo(pose?.aspect ?? set.aspect, 2)
      expect(html, key).toContain(`viewBox="0 0 ${layer.width} ${layer.height}"`)
      expect(layer.eyes.length, key).toBeGreaterThan(0)
      for (const eye of layer.eyes) {
        for (const pair of eye.points.split(' ')) {
          const [x, y] = pair.split(',').map(Number)
          expect(x, key).toBeGreaterThan(0)
          expect(x, key).toBeLessThan(layer.width)
          expect(y, key).toBeGreaterThan(0)
          expect(y, key).toBeLessThan(layer.height)
        }
      }
    }
  }
})
