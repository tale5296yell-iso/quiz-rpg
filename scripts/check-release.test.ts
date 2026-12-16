import { describe, expect, it } from 'vitest'
import { releaseBlocker } from './check-release.ts'

describe('check-release（M23）', () => {
  it('章を待つエリアがあれば止め、なければ通す', () => {
    expect(releaseBlocker([])).toBeNull()
    expect(releaseBlocker(['fruit'])).toContain('fruit')
  })
})
