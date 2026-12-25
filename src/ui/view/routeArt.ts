import darkMap from '../../assets/darkforest-route.webp?no-inline'
import darkSign from '../../assets/darkforest-sign.webp?no-inline'

const maps = import.meta.glob<string>('../../assets/routes/*.webp', {
  eager: true,
  query: '?no-inline',
  import: 'default',
})
const bosses = import.meta.glob<string>('../../assets/art/backdrops/emblem-*.webp', {
  eager: true,
  import: 'default',
})

/** 地図の画像は表示と先読みで同じファイルを使う。ぬしの面には全体地図と同じ紋章を置く。 */
export function routeArt(areaId: string) {
  const map = areaId === 'darkforest' ? darkMap : maps[`../../assets/routes/${areaId}-route.webp`]
  const sign = areaId === 'darkforest' ? darkSign : maps[`../../assets/routes/${areaId}-sign.webp`]
  const boss = bosses[`../../assets/art/backdrops/emblem-${areaId}.webp`]
  return map && sign && boss ? { map, sign, boss } : null
}
