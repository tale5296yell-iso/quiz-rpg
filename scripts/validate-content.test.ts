import { spawnSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { afterEach, describe, expect, it } from 'vitest'
import { validateContentDir } from './validate-content.ts'

const script = resolve(import.meta.dirname, 'validate-content.ts')
const tempDirs: string[] = []

function makeTempDir(): string {
  const dir = mkdtempSync(join(tmpdir(), 'quiz-rpg-validate-'))
  tempDirs.push(dir)
  return dir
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
  it('フォルダがなければ、エラーなし（警告だけ）', () => {
    const report = validateContentDir(join(makeTempDir(), 'missing'))
    expect(report.errors).toEqual([])
    expect(report.warnings).toHaveLength(1)
  })

  it('正しい JSON はエラーにならない（サブフォルダも見る）', () => {
    const dir = makeTempDir()
    mkdirSync(join(dir, 'questions'))
    writeFileSync(join(dir, 'areas.json'), '[]')
    writeFileSync(join(dir, 'questions', 'ikimono.json'), '[{"id":"ikimono-0001"}]')
    const report = validateContentDir(dir)
    expect(report.files).toBe(2)
    expect(report.errors).toEqual([])
  })

  it('壊れた JSON はエラーになる', () => {
    const dir = makeTempDir()
    writeFileSync(join(dir, 'broken.json'), '{ "id": ')
    const report = validateContentDir(dir)
    expect(report.errors).toHaveLength(1)
  })

  it('BOM 付きの JSON は、原因の分かるエラーになる', () => {
    const dir = makeTempDir()
    writeFileSync(join(dir, 'bom.json'), '﻿{}')
    const report = validateContentDir(dir)
    expect(report.errors).toHaveLength(1)
    expect(report.errors[0]).toContain('BOM')
  })
})

describe('validate-content スクリプトの終了コード', () => {
  it('エラーがなければ0（main が動いて結果を表示する）', () => {
    const dir = makeTempDir()
    writeFileSync(join(dir, 'ok.json'), '{}')
    const { status, stdout } = runScript(dir)
    expect(stdout).toContain('コンテンツの検証:')
    expect(status).toBe(0)
  })

  it('エラーがあれば1（prebuild でビルドを止められる）', () => {
    const dir = makeTempDir()
    writeFileSync(join(dir, 'broken.json'), '{ "id": ')
    const { status, stdout } = runScript(dir)
    expect(stdout).toContain('コンテンツの検証:')
    expect(status).toBe(1)
  })
})
