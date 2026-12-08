import { spawnSync } from 'node:child_process'
import { copyFileSync, cpSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { afterEach, describe, expect, it } from 'vitest'
import { validateContentDir } from './validate-content.ts'

const script = resolve(import.meta.dirname, 'validate-content.ts')
const realData = resolve(import.meta.dirname, '..', 'src', 'data')
const tempDirs: string[] = []

function makeTempDir(): string {
  const dir = mkdtempSync(join(tmpdir(), 'quiz-rpg-validate-'))
  tempDirs.push(dir)
  return dir
}

/** 本番のモンスター・エリア・絵の表と、加工した絵を写した、正しいコンテンツのフォルダ（<一時>/data と <一時>/assets/art） */
function makeDataDir(): string {
  const root = makeTempDir()
  const dir = join(root, 'data')
  mkdirSync(join(dir, 'questions'), { recursive: true })
  for (const name of ['monsters.json', 'areas.json', 'retired-ids.json', 'art.json']) {
    copyFileSync(join(realData, name), join(dir, name))
  }
  cpSync(join(realData, '..', 'assets', 'art'), join(root, 'assets', 'art'), { recursive: true })
  return dir
}

function writeQuestions(dir: string, genre: string, questions: unknown[]): void {
  writeFileSync(join(dir, 'questions', `${genre}.json`), JSON.stringify(questions))
}

const question = {
  id: 'ikimono-0001',
  genre: 'ikimono',
  stars: 1,
  text: 'クモの あしは なんぼん？',
  correct: '8ほん',
  wrong: ['6ほん', '4ほん', '10ぽん'],
  explanation: 'クモは こんちゅうでは ないよ。',
}

/** スクリプトを別プロセスで実行し、終了コードと出力を返す */
function runScript(dir: string): { status: number | null; stdout: string } {
  const result = spawnSync(process.execPath, ['--import', 'tsx', script, dir], {
    encoding: 'utf8',
    timeout: 30_000,
  })
  expect(result.error).toBeUndefined()
  return { status: result.status, stdout: result.stdout }
}

afterEach(() => {
  for (const dir of tempDirs.splice(0)) {
    rmSync(dir, { recursive: true, force: true })
  }
})

describe('validateContentDir', () => {
  it('正しいコンテンツは、エラーも警告もない', () => {
    const dir = makeDataDir()
    writeQuestions(dir, 'ikimono', [question])
    const report = validateContentDir(dir)
    expect(report.errors).toEqual([])
    expect(report.warnings).toEqual([])
    expect(report.files).toBe(5)
  })

  it('加工した絵がない・大きさが合わないとエラー（M8 の C7）', () => {
    const dir = makeDataDir()
    writeQuestions(dir, 'ikimono', [question])
    rmSync(join(dir, '..', 'assets', 'art', 'monsters', 'kinokon-blink.webp'))
    copyFileSync(
      join(dir, '..', 'assets', 'art', 'monsters', 'kumagon.webp'),
      join(dir, '..', 'assets', 'art', 'monsters', 'kumagon-blink.webp'),
    )
    copyFileSync(
      join(dir, '..', 'assets', 'art', 'monsters', 'kinokon.webp'),
      join(dir, '..', 'assets', 'art', 'monsters', 'kumagon-noarms.webp'),
    )
    const errors = validateContentDir(dir).errors.join('\n')
    expect(errors).toContain('kinokon-blink.webp: ファイルがありません')
    expect(errors).toContain('kumagon-noarms.webp: 組の絵の大きさが違います')
  })

  it('枠の集計と、準備状況を返す', () => {
    const dir = makeDataDir()
    writeQuestions(dir, 'ikimono', [question])
    const report = validateContentDir(dir)
    expect(report.coverageLines.some((line) => line.startsWith('ikimono'))).toBe(true)
    expect(report.coverageLines.join('\n')).toContain('1(-4)')
    expect(report.readiness.some((line) => line.includes('tabemono'))).toBe(true)
  })

  it('フォルダや必要なファイルがなければエラー', () => {
    expect(validateContentDir(join(makeTempDir(), 'missing')).errors.length).toBeGreaterThan(0)
    const dir = makeTempDir()
    expect(validateContentDir(dir).errors.join('\n')).toContain(
      'monsters.json: ファイルがありません',
    )
  })

  it('壊れた JSON はエラー', () => {
    const dir = makeDataDir()
    writeFileSync(join(dir, 'questions', 'ikimono.json'), '[{ "id": ')
    expect(validateContentDir(dir).errors.join('\n')).toContain('JSON として読めません')
  })

  it('BOM 付きの JSON は、原因の分かるエラー', () => {
    const dir = makeDataDir()
    writeFileSync(join(dir, 'questions', 'ikimono.json'), `﻿${JSON.stringify([question])}`)
    expect(validateContentDir(dir).errors.join('\n')).toContain('BOM')
  })

  it('知らない JSON ファイルはエラー', () => {
    const dir = makeDataDir()
    writeFileSync(join(dir, 'genres.json'), '[]')
    expect(validateContentDir(dir).errors.join('\n')).toContain('genres.json')
  })

  it('問題の検査のエラーと警告を区別する', () => {
    const dir = makeDataDir()
    writeQuestions(dir, 'ikimono', [
      { ...question, text: '{日本|にほん' },
      { ...question, id: 'ikimono-0002', text: '山は？' },
    ])
    const report = validateContentDir(dir)
    expect(report.errors).toHaveLength(1)
    expect(report.errors[0]).toContain('ikimono-0001 text')
    expect(report.warnings).toHaveLength(1)
    expect(report.warnings[0]).toContain('ikimono-0002 text')
  })
})

describe('validate-content スクリプトの終了コード', () => {
  it('エラーがなければ0（main が動いて結果を表示する）', () => {
    const { status, stdout } = runScript(makeDataDir())
    expect(stdout).toContain('問題の枠の集計')
    expect(stdout).toContain('コンテンツの検証:')
    expect(status).toBe(0)
  })

  it('エラーがあれば1（prebuild でビルドを止められる）', () => {
    const dir = makeDataDir()
    writeFileSync(join(dir, 'questions', 'ikimono.json'), '{ "id": ')
    const { status, stdout } = runScript(dir)
    expect(stdout).toContain('コンテンツの検証:')
    expect(status).toBe(1)
  })
})
