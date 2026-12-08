import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'
import {
  checkDist,
  containsText,
  DEV_MARKERS,
  entryChunkPaths,
  TEST_ONLY_MARKERS,
} from './lib/check-dist.ts'

const INDEX = '<script type="module" crossorigin src="/assets/index-abc.js"></script>'

const base = {
  indexHtml: INDEX,
  fixtureMarkers: ['てすと：いきもの'],
  devMarkers: ['じぶんの HP を 1'],
}

describe('containsText', () => {
  it('そのままの文字列と、\\uXXXX に逃がした文字列の両方を見つける', () => {
    expect(containsText('a="てすと"', 'てすと')).toBe(true)
    expect(containsText('a="\\u3066\\u3059\\u3068"', 'てすと')).toBe(true)
    expect(containsText('a="\\u3066\\u3059\\u3068 HP"', 'てすと HP')).toBe(true)
    expect(containsText('a="ほか"', 'てすと')).toBe(false)
  })
})

describe('entryChunkPaths', () => {
  it('index.html の module の script を読む', () => {
    expect(entryChunkPaths(INDEX)).toEqual(['assets/index-abc.js'])
  })
})

describe('checkDist', () => {
  it('fixtures と開発用のコードがなく、問題が別のチャンクにあれば、エラーなし', () => {
    const report = checkDist({
      ...base,
      files: [
        { path: 'assets/index-abc.js', content: 'main' },
        { path: 'assets/ikimono-1.js', content: '"もりの もんだい"' },
      ],
      questionSample: 'もりの もんだい',
    })
    expect(report.errors).toEqual([])
    expect(report.notes.join()).toContain('assets/ikimono-1.js')
  })

  it('fixtures の問題と開発用のコードを見つける', () => {
    const report = checkDist({
      ...base,
      files: [
        { path: 'assets/index-abc.js', content: 'てすと：いきもの' },
        { path: 'assets/DebugPanel-1.js', content: 'じぶんの HP を 1' },
      ],
      questionSample: null,
    })
    expect(report.errors).toHaveLength(2)
  })

  it('問題がエントリーのチャンクにあればエラー', () => {
    const report = checkDist({
      ...base,
      files: [{ path: 'assets/index-abc.js', content: 'もりの もんだい' }],
      questionSample: 'もりの もんだい',
    })
    expect(report.errors.join()).toContain('エントリー')
  })

  it('問題が0件なら、確かめを省いたと知らせる', () => {
    const report = checkDist({
      ...base,
      files: [{ path: 'assets/index-abc.js', content: '' }],
      questionSample: null,
    })
    expect(report.errors).toEqual([])
    expect(report.notes.join()).toContain('省きました')
  })

  it('テスト用のライブラリ（fake-indexeddb）を見つける', () => {
    const report = checkDist({
      ...base,
      testOnlyMarkers: TEST_ONLY_MARKERS,
      files: [{ path: 'assets/index-abc.js', content: `x="${TEST_ONLY_MARKERS[0] ?? ''}"` }],
      questionSample: null,
    })
    expect(report.errors.join()).toContain('テスト用のライブラリ')
  })

  it('テスト用のライブラリの目印は、fake-indexeddb の中にある（目印が古くならないように）', () => {
    const errors = readFileSync(
      resolve(
        import.meta.dirname,
        '..',
        'node_modules',
        'fake-indexeddb',
        'build',
        'esm',
        'lib',
        'errors.js',
      ),
      'utf8',
    )
    for (const marker of TEST_ONLY_MARKERS) expect(errors).toContain(marker)
  })

  it('開発用の目印は、開発用パネルの中にある（目印が古くならないように）', () => {
    const panel = readFileSync(
      resolve(import.meta.dirname, '..', 'src', 'dev', 'DebugPanel.tsx'),
      'utf8',
    )
    for (const marker of DEV_MARKERS) expect(panel).toContain(marker)
  })
})
