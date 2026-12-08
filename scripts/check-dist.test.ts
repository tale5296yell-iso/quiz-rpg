import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'
import {
  checkDist,
  containsText,
  DEV_MARKERS,
  entryChunkPaths,
  hasImmutableAssets,
  hasNoindex,
  MAX_CHUNK_BYTES,
  TEST_ONLY_MARKERS,
} from './lib/check-dist.ts'

const NOINDEX = '<meta name="robots" content="noindex, nofollow" />'
const INDEX = `${NOINDEX}<script type="module" crossorigin src="/assets/index-abc.js"></script>`
const HEADERS = '/assets/*\n  Cache-Control: public, max-age=31536000, immutable\n'

const base = {
  indexHtml: INDEX,
  fixtureMarkers: ['てすと：いきもの'],
  devMarkers: ['じぶんの HP を 1'],
  headersFile: HEADERS,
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

  it('先読みする依存のチャンク（modulepreload）も、最初に読むチャンクに数える', () => {
    const html = `${INDEX}<link rel="modulepreload" crossorigin href="/assets/vendor-1.js">`
    expect(entryChunkPaths(html)).toEqual(['assets/index-abc.js', 'assets/vendor-1.js'])
  })
})

describe('hasNoindex', () => {
  it('robots の noindex の meta を見つける', () => {
    expect(hasNoindex(NOINDEX)).toBe(true)
    expect(hasNoindex('<meta name="robots" content="index">')).toBe(false)
    expect(hasNoindex('<title>noindex</title>')).toBe(false)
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

  it('問題が、先読みする依存のチャンクに入っていてもエラー', () => {
    const report = checkDist({
      ...base,
      indexHtml: `${INDEX}<link rel="modulepreload" href="/assets/vendor-1.js">`,
      files: [
        { path: 'assets/index-abc.js', content: 'main' },
        { path: 'assets/vendor-1.js', content: 'もりの もんだい' },
      ],
      questionSample: 'もりの もんだい',
    })
    expect(report.errors.join()).toContain('assets/vendor-1.js')
  })

  it('JS のチャンクが上限を超えたらエラー（CSS などは数えない）', () => {
    const big = 'a'.repeat(MAX_CHUNK_BYTES + 1)
    const report = checkDist({
      ...base,
      files: [
        { path: 'assets/index-abc.js', content: big },
        { path: 'index.html', content: big },
      ],
      questionSample: null,
    })
    expect(report.errors).toHaveLength(1)
    expect(report.errors.join()).toContain('assets/index-abc.js')
  })

  it('noindex の meta と _headers がなければエラー', () => {
    const report = checkDist({
      ...base,
      indexHtml: '<script type="module" src="/assets/index-abc.js"></script>',
      files: [{ path: 'assets/index-abc.js', content: '' }],
      questionSample: null,
      headersFile: null,
    })
    expect(report.errors.join()).toContain('noindex')
    expect(report.errors.join()).toContain('_headers')
  })

  it('_headers に /assets/* の長いキャッシュがなければエラー', () => {
    const report = checkDist({
      ...base,
      files: [{ path: 'assets/index-abc.js', content: '' }],
      questionSample: null,
      headersFile: '/*\n  X-Frame-Options: DENY\n',
    })
    expect(report.errors.join()).toContain('キャッシュ')
  })

  it('immutable が /assets/* の下になければエラー（ほかのパスの下にあっても数えない）', () => {
    expect(hasImmutableAssets(HEADERS)).toBe(true)
    expect(hasImmutableAssets(`# コメント\n${HEADERS}`)).toBe(true)
    expect(
      hasImmutableAssets(
        '/assets/*\n  X-Test: 1\n/other/*\n  Cache-Control: max-age=1, immutable\n',
      ),
    ).toBe(false)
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
