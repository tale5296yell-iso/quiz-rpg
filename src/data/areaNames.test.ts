// エリアとステージの名前は、見出しなので分かち書きにしない（短い名前を空白で分けると、かえって不自然。
// いその決定 2026-12-17。せりふ・物語・説明の文は今までどおり分かち書き）

import { describe, expect, it } from 'vitest'
import areas from './areas.json' with { type: 'json' }

describe('エリアとステージの名前', () => {
  it('半角の空白を入れない', () => {
    const names = areas.flatMap((a) => [a.name, ...a.stages.map((s) => s.name ?? '')])
    expect(names.filter((n) => n.includes(' '))).toEqual([])
  })
})
