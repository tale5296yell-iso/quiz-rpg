// モンスターの絵の CSS の検査（M8 の C8）：アニメーションで動かすのは transform と opacity だけ。
// 動きを減らす設定と「止める」で、動きをなくす。

import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'

const css = readFileSync(
  resolve(import.meta.dirname, '..', 'src', 'ui', 'art', 'monsterArt.css'),
  'utf8',
).replace(/\/\*[\s\S]*?\*\//g, '')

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

describe('monsterArt.css', () => {
  const frames = keyframes(css)

  it('待機の動き（呼吸・まばたき・腕）の @keyframes がある', () => {
    expect(frames.map((f) => f.name).sort()).toEqual([
      'monster-arm-l',
      'monster-arm-r',
      'monster-blink',
      'monster-breathe',
    ])
  })

  it('@keyframes で動かすのは transform と opacity だけ', () => {
    for (const { name, body } of frames) {
      const properties = [...body.matchAll(/([a-z-]+)\s*:/g)].map((m) => m[1])
      expect(properties.length, name).toBeGreaterThan(0)
      for (const property of properties) expect(['transform', 'opacity'], name).toContain(property)
    }
  })

  it('filter を使わない（動く絵に filter をかけない。plan-v0.2 8章）', () => {
    expect(css).not.toMatch(/(?:^|[\s;{])filter\s*:/)
  })

  it('動きを減らす設定と「止める」で、animation: none', () => {
    expect(css).toMatch(/@media \(prefers-reduced-motion: reduce\)\s*\{[^}]*animation: none/)
    expect(css).toMatch(/\.monster-art\[data-still\][^{]*\{\s*animation: none/)
  })
})
