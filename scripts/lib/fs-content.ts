// コンテンツ・下書き・台帳のファイルの読み書き（scripts 専用）。
// 検査の中身は src/data/parseContent.ts と scripts/lib/pipeline.ts の純粋関数に任せ、ここではファイルだけを扱う。

import { existsSync, readdirSync, readFileSync, renameSync, statSync, writeFileSync } from 'node:fs'
import { join, relative } from 'node:path'
import { artNameFromPath } from '../../src/data/art.ts'
import { genreFromFileName, type RawContent } from '../../src/data/parseContent.ts'
import type { ArtFile } from './art-files.ts'
import { webpSize } from './art-image.ts'

export type JsonRead = { ok: true; value: unknown } | { ok: false; error: string }

/** JSON のファイルを読む。BOM 付き・壊れた JSON は、原因の分かるエラーにする */
export function readJsonFile(path: string, label: string): JsonRead {
  let text: string
  try {
    text = readFileSync(path, 'utf8')
  } catch {
    return { ok: false, error: `${label}: 読めません` }
  }
  if (text.startsWith('﻿')) {
    return {
      ok: false,
      error: `${label}: BOM 付きの UTF-8 です。BOM なしの UTF-8 で保存してください`,
    }
  }
  try {
    return { ok: true, value: JSON.parse(text) }
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error)
    return { ok: false, error: `${label}: JSON として読めません（${message}）` }
  }
}

function isDirectory(path: string): boolean {
  try {
    return statSync(path).isDirectory()
  } catch {
    return false
  }
}

/** フォルダの中の .json ファイル名（名前の順） */
function listJson(dir: string): string[] {
  if (!isDirectory(dir)) return []
  return readdirSync(dir)
    .filter((name) => name.endsWith('.json'))
    .sort()
}

export type RawContentRead = {
  readonly raw: RawContent
  /** 読めなかったファイル（JSON の誤りなど） */
  readonly errors: readonly string[]
  readonly files: number
}

/**
 * src/data を読んで、parseContent に渡す生の値を作る。
 * 読めないファイルはエラーとして返し、その値は undefined として渡す（スキーマのエラーにもなる）。
 */
export function readRawContent(dataDir: string): RawContentRead {
  const errors: string[] = []
  let files = 0
  if (!isDirectory(dataDir)) {
    errors.push(`コンテンツのフォルダがありません: ${dataDir}`)
  }
  const readRequired = (name: string): unknown => {
    const path = join(dataDir, name)
    if (!existsSync(path)) {
      errors.push(`${name}: ファイルがありません`)
      return undefined
    }
    files += 1
    const read = readJsonFile(path, name)
    if (!read.ok) {
      errors.push(read.error)
      return undefined
    }
    return read.value
  }
  const questionFiles: Record<string, unknown> = {}
  for (const name of listJson(join(dataDir, 'questions'))) {
    files += 1
    const read = readJsonFile(join(dataDir, 'questions', name), `questions/${name}`)
    if (read.ok) {
      questionFiles[genreFromFileName(name)] = read.value
    } else {
      errors.push(read.error)
    }
  }
  const raw: RawContent = {
    questionFiles,
    monsters: readRequired('monsters.json'),
    areas: readRequired('areas.json'),
    retiredIds: readRequired('retired-ids.json'),
    // 絵の表示のデータ（M8）。なければ絵文字だけで遊ぶ
    ...(existsSync(join(dataDir, 'art.json')) ? { art: readRequired('art.json') } : {}),
  }
  const known = new Set(['monsters.json', 'areas.json', 'retired-ids.json', 'art.json'])
  for (const name of listJson(dataDir)) {
    if (!known.has(name))
      errors.push(`${name}: 知らないファイルです（src/data に置けるのは決まったファイルだけ）`)
  }
  return { raw, errors, files }
}

/** 加工した絵（artDir の下の .webp）の一覧。フォルダがなければ空 */
export function readArtFiles(artDir: string): ArtFile[] {
  const walk = (dir: string): string[] =>
    isDirectory(dir)
      ? readdirSync(dir)
          .sort()
          .flatMap((name) => {
            const path = join(dir, name)
            return isDirectory(path) ? walk(path) : [path]
          })
      : []
  return walk(artDir).flatMap((path) => {
    const name = artNameFromPath(relative(artDir, path))
    if (name === null) return []
    const bytes = readFileSync(path)
    return [{ name, bytes: bytes.length, size: webpSize(new Uint8Array(bytes)) }]
  })
}

/** 下書きのファイルを読む（キーはファイル名） */
export function readDraftFiles(draftsDir: string): {
  files: Record<string, unknown>
  errors: string[]
} {
  const files: Record<string, unknown> = {}
  const errors: string[] = []
  for (const name of listJson(draftsDir)) {
    const read = readJsonFile(join(draftsDir, name), `drafts/${name}`)
    if (read.ok) {
      files[name] = read.value
    } else {
      errors.push(read.error)
    }
  }
  return { files, errors }
}

/** 取り込み台帳を読む。なければ空の台帳 */
export function readLedger(path: string): JsonRead {
  if (!existsSync(path)) return { ok: true, value: {} }
  return readJsonFile(path, 'approved.json')
}

/** 一時ファイルに書いてから名前を変える（途中で止まっても、壊れたファイルを残さない） */
export function writeFileAtomic(path: string, text: string): void {
  const temp = `${path}.tmp-${process.pid}`
  writeFileSync(temp, text, 'utf8')
  renameSync(temp, path)
}
