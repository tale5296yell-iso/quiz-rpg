import { describe, expect, it } from 'vitest'
import { versionLabel } from './versionView.ts'

describe('versionLabel', () => {
  it('コミットの番号の先頭7字を返す', () => {
    expect(versionLabel('50c73cd1234567890abcdef')).toBe('50c73cd')
  })
  it('7字より短ければ、そのまま返す', () => {
    expect(versionLabel('abc')).toBe('abc')
  })
})
