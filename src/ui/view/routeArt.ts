import { backdropFile } from '../../data/art.ts'
import { ART_URLS, ROUTE_URLS } from '../../data/load.ts'

/** 表示と先読みで同じファイルを使う。ぬしの面には全体地図と同じ紋章を置く。 */
export function routeArt(areaId: string) {
  const base = areaId === 'darkforest' ? '../assets/darkforest' : `../assets/routes/${areaId}`
  const map = ROUTE_URLS[`${base}-route.webp`]
  const sign = ROUTE_URLS[`${base}-sign.webp`]
  const boss = ART_URLS[backdropFile(`emblem-${areaId}`)]
  return map && sign && boss ? { map, sign, boss } : null
}
