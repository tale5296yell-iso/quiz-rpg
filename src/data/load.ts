// コンテンツの読み込み口（Vite 専用）。本番コードでコンテンツの JSON を読むのは、このファイルだけ（design.md 9.4）。
// 問題は import.meta.glob の動的 import で別のチャンクに分け、本体のバンドルから外す。
// 検証は parseContent に任せる（scripts/validate-content.ts と同じ検査）。

import { BALANCE } from '../game/balance.ts'
import { artNameFromPath } from './art.ts'
import { genreFromFileName, type Issue, parseContent, type RawContent } from './parseContent.ts'
import type { Content } from './schema.ts'

// 道しるべの背景には同じ名前の紋章を使う。地図と木札も URL のみをここで集める。
export const ROUTE_URLS = import.meta.glob<string>(
  ['../assets/routes/*.webp', '../assets/darkforest-{route,sign}.webp'],
  { eager: true, query: '?no-inline', import: 'default' },
)

const questionModules = import.meta.glob<unknown>('./questions/*.json', { import: 'default' })

/**
 * 加工した絵（src/assets/art）の「名前 → ハッシュ付きの URL」の表（M8 の D5）。
 * 名前は art.ts の決まり（例 "monsters/kinokon-blink"）。中身は URL の文字列だけなので eager で読む
 */
// ゲームでは使わない制作確認用の表情は、開発サーバーの絵の一覧でだけ読む。
const artModules = import.meta.glob<string>(
  ['../assets/art/**/*.webp', '!../assets/art/monsters/*-defeated.webp'],
  {
    eager: true,
    query: '?url',
    import: 'default',
  },
)
export const ART_URLS: Readonly<Record<string, string>> = Object.fromEntries(
  Object.entries(artModules).flatMap(([path, url]) => {
    const name = artNameFromPath(path)
    return name === null ? [] : [[name, url]]
  }),
)

/** コンテンツにエラーがあった（ビルド前の検証を通っていれば起きない） */
export class ContentError extends Error {
  readonly issues: readonly Issue[]
  constructor(issues: readonly Issue[]) {
    const errors = issues.filter((issue) => issue.level === 'error')
    super(
      `コンテンツにエラーが ${errors.length} 件あります: ${errors
        .slice(0, 3)
        .map((issue) => `${issue.where}: ${issue.message}`)
        .join(' / ')}`,
    )
    this.name = 'ContentError'
    this.issues = issues
  }
}

/** 検証する前の生の値を読む（テストで警告まで確かめるために公開する） */
export async function loadRawContent(): Promise<RawContent> {
  const questionEntries = await Promise.all(
    Object.entries(questionModules).map(
      async ([path, load]) => [genreFromFileName(path), await load()] as const,
    ),
  )
  const [monsters, areas, retiredIds, art] = await Promise.all([
    import('./monsters.json').then((m) => m.default),
    import('./areas.json').then((m) => m.default),
    import('./retired-ids.json').then((m) => m.default),
    import('./art.json').then((m) => m.default),
  ])
  const questionFiles = Object.fromEntries(questionEntries)
  // 承認前の問題は開発パネル付きの仮公開でのみ試遊する。本番の問題集とIDは分ける。
  if (import.meta.env.DEV && import.meta.env.MODE === 'story') {
    const drafts = import.meta.glob<{ draftId: string; genre: string; warn?: string }[]>(
      '../../content/drafts/*-v{10,11}.json',
      { import: 'default' },
    )
    for (const [genre, pool] of questionEntries) {
      if (Array.isArray(pool)) questionFiles[genre] = [...pool]
    }
    for (const group of await Promise.all(Object.values(drafts).map((load) => load()))) {
      for (const { draftId, warn: _warn, ...question } of group) {
        const pool = questionFiles[question.genre]
        if (!Array.isArray(pool)) throw new Error(draftId)
        const number = Number(draftId.split('-').at(-1))
        pool.push({ ...question, id: `${question.genre}-${10000 + number}` })
      }
    }
  }
  return { questionFiles, monsters, areas, retiredIds, art }
}

async function loadUncached(): Promise<Content> {
  const result = parseContent(await loadRawContent(), { balance: BALANCE })
  if (result.content === null) {
    throw new ContentError(result.issues)
  }
  return result.content
}

export type FixtureSet = 'full' | 'sparse'

/**
 * 開発ビルドの ?content=fixtures で、本番の問題の代わりに fixtures（tests/fixtures/content/）を読む（M3 の D13）。
 * import.meta.glob は、DEV の確かめの後に置く（本番のビルドに fixtures のチャンクを作らないため）。
 */
export async function loadFixtureContent(set: FixtureSet): Promise<Content> {
  if (!import.meta.env.DEV) throw new Error('fixtures は開発ビルドだけで使えます')
  const modules =
    set === 'full'
      ? import.meta.glob<unknown>('../../tests/fixtures/content/full/questions/*.json', {
          import: 'default',
        })
      : import.meta.glob<unknown>('../../tests/fixtures/content/sparse/questions/*.json', {
          import: 'default',
        })
  const questionEntries = await Promise.all(
    Object.entries(modules).map(
      async ([path, load]) => [genreFromFileName(path), await load()] as const,
    ),
  )
  const [monsters, areas] = await Promise.all([
    import('../../tests/fixtures/content/monsters.json').then((m) => m.default),
    import('../../tests/fixtures/content/areas.json').then((m) => m.default),
  ])
  const result = parseContent(
    // fixtures のモンスターは絵文字だけ（本番の絵の表は使わない）
    { questionFiles: Object.fromEntries(questionEntries), monsters, areas, retiredIds: [] },
    { balance: BALANCE },
  )
  if (result.content === null) throw new ContentError(result.issues)
  return result.content
}

let cache: Promise<Content> | null = null

/** コンテンツを読み込む（2回目以降は同じ結果を返す。失敗したときは、次の呼び出しでやり直す） */
export function loadContent(): Promise<Content> {
  cache ??= loadUncached().catch((error: unknown) => {
    cache = null
    throw error
  })
  return cache
}
