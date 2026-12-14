// 物語の版だけが読む story.css と、いつも読む見た目の名前がぶつからないことの検査（M22）。
// ステータスの窓と会話の窓が同じ .st-win で、物語の版だけステータスの窓が重なった（いその指摘 2026-12-15）。

import { readdirSync, readFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { describe, expect, it } from 'vitest'

const files = (dir: string, ext: string): string[] =>
  readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    const path = join(dir, e.name)
    return e.isDirectory() ? files(path, ext) : path.endsWith(ext) ? [path] : []
  })

/** CSS の中で、物語の名前（st-・lt-・mj-・ma-）で始まるクラスと動きの名前 */
function names(css: string): string[] {
  const body = css.replace(/\/\*[\s\S]*?\*\//g, '')
  const classes = [...body.matchAll(/\.((?:st|lt|mj|ma)-[\w-]+)/g)].map((m) => m[1] ?? '')
  const frames = [...body.matchAll(/@keyframes\s+([\w-]+)/g)].map((m) => `@${m[1]}`)
  return [...new Set([...classes, ...frames])]
}

describe('story.css の名前', () => {
  it('いつも読む CSS と、同じ名前のクラス・動きを作らない', () => {
    const story = names(readFileSync(resolve('src/story/story.css'), 'utf8'))
    expect(story).toContain('st-say')
    const shared = new Set(
      files(resolve('src/ui'), '.css').flatMap((f) => names(readFileSync(f, 'utf8'))),
    )
    expect(story.filter((n) => shared.has(n))).toEqual([])
  })
})
