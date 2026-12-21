// 絵と見た目の CSS の検査（M8 の C8、M9 の C3）：アニメーションと transition で動かすのは transform と opacity だけ
// （plan-v0.2 8章。古い端末で重くしない）。filter を使わない。動きを減らす設定で動きをなくす。
// 戦闘の部品（src/ui/screens/battle）では、Tailwind の transition-all なども使わない。

import { readdirSync, readFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { describe, expect, it } from 'vitest'

const root = resolve(import.meta.dirname, '..')
const read = (...path: string[]) =>
  readFileSync(resolve(root, ...path), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '')

const FILES = {
  monsterArt: read('src', 'ui', 'art', 'monsterArt.css'),
  theme: read('src', 'ui', 'theme', 'theme.css'),
  battle: read('src', 'ui', 'theme', 'battle.css'),
  battleFx: read('src', 'ui', 'theme', 'battleFx.css'),
  field: read('src', 'ui', 'theme', 'field.css'),
  map: read('src', 'ui', 'theme', 'map.css'),
  menu: read('src', 'ui', 'theme', 'menu.css'),
  transition: read('src', 'ui', 'theme', 'transition.css'),
  story: read('src', 'story', 'story.css'),
} as const

/** @keyframes の名前と中身（入れ子の波かっこを数えて切り出す） */
function keyframes(source: string): { name: string; body: string }[] {
  const found: { name: string; body: string }[] = []
  const pattern = /@keyframes\s+([\w-]+)\s*\{/g
  for (const match of source.matchAll(pattern)) {
    let depth = 1
    let i = (match.index ?? 0) + match[0].length
    const start = i
    while (i < source.length && depth > 0) {
      if (source[i] === '{') depth += 1
      if (source[i] === '}') depth -= 1
      i += 1
    }
    found.push({ name: match[1] ?? '', body: source.slice(start, i - 1) })
  }
  return found
}

/** prefers-reduced-motion の @media の中身 */
function reducedBlock(source: string): string {
  const start = source.indexOf('@media (prefers-reduced-motion: reduce)')
  if (start < 0) return ''
  let i = source.indexOf('{', start) + 1
  let depth = 1
  const from = i
  while (i < source.length && depth > 0) {
    if (source[i] === '{') depth += 1
    if (source[i] === '}') depth -= 1
    i += 1
  }
  return source.slice(from, i - 1)
}

describe('monsterArt.css', () => {
  const css = FILES.monsterArt

  it('待機の動き（呼吸・ゆっくりの呼吸・まばたき・腕）と構え（登場・被弾・攻撃・倒れる）の @keyframes がある', () => {
    expect(
      keyframes(css)
        .map((f) => f.name)
        .sort(),
    ).toEqual([
      'monster-appear',
      'monster-arm-l',
      'monster-arm-r',
      'monster-blink',
      'monster-breathe',
      'monster-breathe-calm',
      'monster-contact',
      'monster-down',
      'monster-fade',
      'monster-flash',
      'monster-hit',
      'monster-lunge',
      'monster-swing-l',
      'monster-swing-r',
    ])
  })

  it('「止める」で animation: none', () => {
    expect(css).toMatch(/\.monster-art\[data-still\][^{]*\{\s*animation: none/)
  })
})

describe.each(Object.entries(FILES))('%s', (_name, css) => {
  it('@keyframes で動かすのは transform と opacity だけ', () => {
    for (const { name, body } of keyframes(css)) {
      const properties = [...body.matchAll(/([a-z-]+)\s*:/g)].map((m) => m[1])
      expect(properties.length, name).toBeGreaterThan(0)
      for (const property of properties) expect(['transform', 'opacity'], name).toContain(property)
    }
  })

  it('transition で動かすのも transform と opacity だけ（all を使わない）', () => {
    for (const match of css.matchAll(/(?:^|[\s;{])transition\s*:\s*([^;}]+)/g)) {
      const value = match[1] ?? ''
      for (const part of value.split(',')) {
        const property = part.trim().split(/\s+/)[0] ?? ''
        if (property === 'none') continue
        expect(['transform', 'opacity'], value).toContain(property)
      }
    }
  })

  it('filter を使わない（動く絵に filter をかけない。plan-v0.2 8章）', () => {
    expect(css).not.toMatch(/(?:^|[\s;{])filter\s*:/)
  })

  it('動きがあるなら、動きを減らす設定で animation: none にする', () => {
    if (!/animation\s*:/.test(css)) return
    expect(reducedBlock(css)).toMatch(/animation: none/)
  })
})

describe('battleFx.css の動きを減らす設定', () => {
  it('読ませるもの（文字・ダメージの数）は、opacity だけの bfx-hold で出して消す（長さを縮めない）', () => {
    const block = reducedBlock(FILES.battleFx)
    expect(block).toMatch(/\.bfx-banner[\s\S]*\.bfx-dmg\s*\{\s*animation: bfx-hold/)
    const hold = keyframes(FILES.battleFx).find((f) => f.name === 'bfx-hold')
    expect(hold?.body).not.toMatch(/transform/)
  })
})

describe('戦闘の部品の Tailwind', () => {
  const dir = resolve(root, 'src', 'ui', 'screens', 'battle')
  const sources = readdirSync(dir)
    .filter((f) => f.endsWith('.tsx'))
    .map((f) => ({ f, text: readFileSync(join(dir, f), 'utf8') }))

  it('transition は transform と opacity だけ（transition-all・transition-[width] などを使わない）', () => {
    for (const { f, text } of sources) {
      for (const m of text.matchAll(/\btransition(?:-[\w[\],-]+)?/g)) {
        expect(['transition-transform', 'transition-opacity'], f).toContain(m[0])
      }
    }
  })
})
