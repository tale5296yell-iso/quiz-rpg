// 魔法の図書館（M28）の絵の完成状態の検査。
// 通常の9体とぬし・レアの全11体の絵と目閉じ、道の背景、ぬしの部屋、窓の絵、物語の2枚の絵が、登録されていて、WebP の実体があることを確かめる。
// データの決まり（ステージ・HP など）は content-library.test.ts が確かめるので、ここでは絵だけを見る。

import { existsSync, readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'

const root = resolve(import.meta.dirname, '..')
const readJson = (...path: string[]): unknown =>
  JSON.parse(readFileSync(resolve(root, ...path), 'utf8'))

type MonsterRow = { id: string; art?: { emoji?: string; image?: string } }
type AreaRow = { id: string; bossId: string; rareMonsterId?: string; art?: { sheet?: string } }
type EyesRow = { x: number; y: number; rx: number; ry: number }
type ArtJson = {
  monsters: Record<string, { aspect: number; eyes?: EyesRow }>
  backdrops: Record<
    string,
    { kind: string; aspect: number; vanish?: number[]; encounter?: number[] }
  >
}

const monsters = readJson('src', 'data', 'monsters.json') as MonsterRow[]
const areas = readJson('src', 'data', 'areas.json') as AreaRow[]
const artJson = readJson('src', 'data', 'art.json') as ArtJson

const library = areas.find((a) => a.id === 'library')
const monsterIds = monsters.map((m) => m.id).filter((id) => id.endsWith('-library'))
// 修行の子（training*-library）は全エリア共通の絵なので、ここでは見ない
const libraryMonsters = monsters.filter(
  (m) => m.id.endsWith('-library') && !m.id.startsWith('training'),
)

/** WebP の実体か（RIFF ヘッダー + WEBP の印）。無ければ理由を返す */
function webpProblem(path: string): string | null {
  if (!existsSync(path)) return `${path} がありません`
  const bytes = readFileSync(path)
  if (bytes.length < 64) return `${path} が小さすぎます（${bytes.length} バイト）`
  if (bytes.subarray(0, 4).toString('ascii') !== 'RIFF') return `${path} は RIFF ではありません`
  if (bytes.subarray(8, 12).toString('ascii') !== 'WEBP') return `${path} は WebP ではありません`
  return null
}

const monsterFile = (image: string, blink = false) =>
  resolve(root, 'src', 'assets', 'art', 'monsters', `${image}${blink ? '-blink' : ''}.webp`)
const backdropFile = (name: string) =>
  resolve(root, 'src', 'assets', 'art', 'backdrops', `${name}.webp`)
const storyFile = (name: string) => resolve(root, 'src', 'story', 'assets', `${name}.webp`)

describe('魔法の図書館の絵：モンスター', () => {
  it('図書館には、ぬし・レアを含めて通常の11体（ザコ9・ぬし・レア）がいる', () => {
    expect(library).toBeDefined()
    expect(libraryMonsters).toHaveLength(11)
    expect(libraryMonsters.map((m) => m.id)).toContain(library?.bossId)
    expect(libraryMonsters.map((m) => m.id)).toContain(library?.rareMonsterId)
    expect(monsterIds.length).toBeGreaterThanOrEqual(11)
  })

  it.each(libraryMonsters.map((m) => [m.id, m] as const))(
    '%s：絵の名前（art.image）があり、絵と目閉じの WebP が実在する',
    (_id, m) => {
      const image = m.art?.image
      expect(image, `${m.id} に art.image がありません`).toBeTruthy()
      if (image === undefined) return
      expect(webpProblem(monsterFile(image))).toBeNull()
      expect(webpProblem(monsterFile(image, true))).toBeNull()
    },
  )

  it.each(libraryMonsters.map((m) => [m.id, m] as const))(
    '%s：art.json に、縦横比と目閉じの位置が登録されている',
    (_id, m) => {
      const image = m.art?.image
      if (image === undefined) throw new Error(`${m.id} に art.image がありません`)
      const entry = artJson.monsters[image]
      expect(entry, `art.json に ${image} がありません`).toBeDefined()
      if (entry === undefined) return
      expect(entry.aspect).toBeGreaterThan(0)
      const eyes = entry.eyes
      expect(eyes, `${image} の eyes がありません`).toBeDefined()
      if (eyes === undefined) return
      for (const v of [eyes.x, eyes.y, eyes.rx, eyes.ry]) {
        expect(v).toBeGreaterThan(0)
        expect(v).toBeLessThanOrEqual(1)
      }
    },
  )

  it('絵の名前は11体で重ならない（別のモンスターの絵を使い回していない）', () => {
    const images = libraryMonsters.map((m) => m.art?.image)
    expect(new Set(images).size).toBe(images.length)
  })
})

describe('魔法の図書館の絵：背景・窓・物語', () => {
  const fields = ['library-field-1', 'library-field-2', 'library-field-3', 'library-field-4']

  it.each(fields)(
    '%s：道の背景が登録され（field・消失点・出会いの位置）、WebP が実在する',
    (name) => {
      const entry = artJson.backdrops[name]
      expect(entry, `art.json の backdrops に ${name} がありません`).toBeDefined()
      expect(entry?.kind).toBe('field')
      expect(entry?.aspect).toBeGreaterThan(0)
      for (const pos of [entry?.vanish, entry?.encounter]) {
        expect(pos).toHaveLength(2)
        for (const v of pos ?? []) {
          expect(v).toBeGreaterThanOrEqual(0)
          expect(v).toBeLessThanOrEqual(1)
        }
      }
      expect(webpProblem(backdropFile(name))).toBeNull()
    },
  )

  it('library-lair：ぬしの部屋（battle）が登録され、WebP が実在する', () => {
    const entry = artJson.backdrops['library-lair']
    expect(entry, 'art.json の backdrops に library-lair がありません').toBeDefined()
    expect(entry?.kind).toBe('battle')
    expect(entry?.aspect).toBeGreaterThan(0)
    expect(webpProblem(backdropFile('library-lair'))).toBeNull()
  })

  it('sheet-library：窓の絵（sheet）が登録され、WebP が実在する', () => {
    const entry = artJson.backdrops['sheet-library']
    expect(entry, 'art.json の backdrops に sheet-library がありません').toBeDefined()
    expect(entry?.kind).toBe('sheet')
    expect(entry?.aspect).toBeGreaterThan(0)
    expect(webpProblem(backdropFile('sheet-library'))).toBeNull()
    expect(library?.art?.sheet).toBe('sheet-library')
  })

  it('図書館のぬし戦の背景は library-lair（他のエリアの部屋を使い回さない）', () => {
    const boss = (library?.art as { boss?: string } | undefined)?.boss
    expect(boss).toBe('library-lair')
  })

  it.each(['story-library-journal', 'story-library-journal-last'])(
    '%s：物語の絵の WebP が実在する',
    (name) => {
      expect(webpProblem(storyFile(name))).toBeNull()
    },
  )
})
