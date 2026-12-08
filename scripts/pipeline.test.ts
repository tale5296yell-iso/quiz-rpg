// 問題の制作パイプラインの通しテスト（M1 完了条件 C9〜C12）。
// 一時フォルダに src/data と content を作り、下書き → TSV → 取り込み を実行する（本物の src/data には触れない）。

import { spawnSync } from 'node:child_process'
import {
  copyFileSync,
  cpSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { afterEach, describe, expect, it } from 'vitest'
import { DraftFileSchema } from '../src/data/schema.ts'
import { runApprove } from './approve.ts'
import { runExport } from './export-review.ts'
import {
  decodeTsvBytes,
  encodeTsv,
  makeRecord,
  parseTsv,
  type TsvRecord,
  toRecords,
} from './lib/review-tsv.ts'
import { validateContentDir } from './validate-content.ts'

const projectRoot = resolve(import.meta.dirname, '..')
const sampleDrafts = join(projectRoot, 'tests', 'fixtures', 'drafts', 'ikimono-sample.json')
const DATE = '20261208'
const tempDirs: string[] = []

afterEach(() => {
  for (const dir of tempDirs.splice(0)) rmSync(dir, { recursive: true, force: true })
})

/** 一時フォルダに、本番のモンスターとエリア、サンプルの下書きを置く */
function setup(retiredIds: string[] = []): string {
  const root = mkdtempSync(join(tmpdir(), 'quiz-rpg-pipeline-'))
  tempDirs.push(root)
  mkdirSync(join(root, 'src', 'data', 'questions'), { recursive: true })
  mkdirSync(join(root, 'content', 'drafts'), { recursive: true })
  mkdirSync(join(root, 'content', 'review'), { recursive: true })
  for (const name of ['monsters.json', 'areas.json', 'art.json']) {
    copyFileSync(join(projectRoot, 'src', 'data', name), join(root, 'src', 'data', name))
  }
  writeFileSync(join(root, 'src', 'data', 'retired-ids.json'), JSON.stringify(retiredIds))
  // 加工した絵（validate-content が art.json と照らす。M8）
  cpSync(join(projectRoot, 'src', 'assets', 'art'), join(root, 'src', 'assets', 'art'), {
    recursive: true,
  })
  copyFileSync(sampleDrafts, join(root, 'content', 'drafts', 'ikimono-sample.json'))
  return root
}

/** 書き出して、新しくできた TSV のパスを返す */
function exportTsv(root: string): string {
  const reviewDir = join(root, 'content', 'review')
  const before = new Set(readdirSync(reviewDir))
  const result = runExport({ root, genre: 'ikimono', date: DATE, dryRun: false })
  expect(result.exitCode, result.lines.join('\n')).toBe(0)
  const created = readdirSync(reviewDir).filter((name) => !before.has(name))
  const [name] = created
  if (name === undefined || created.length !== 1) throw new Error('TSV が1つ書き出されていません')
  return join(reviewDir, name)
}

function readRecords(path: string): TsvRecord[] {
  const decoded = decodeTsvBytes(readFileSync(path))
  if (!decoded.ok) throw new Error(decoded.error)
  const rows = parseTsv(decoded.text)
  if (!rows.ok) throw new Error(rows.error)
  const table = toRecords(rows.rows)
  if (!table.ok) throw new Error(table.error)
  return table.records.map((r) => r.record)
}

/** 確認者の操作をまねて、TSV の行を書き換える */
function editTsv(path: string, edit: (record: TsvRecord) => Partial<TsvRecord>): void {
  const records = readRecords(path).map((record) => {
    const patch = edit(record)
    return makeRecord((column) => patch[column] ?? record[column])
  })
  writeFileSync(path, encodeTsv(records))
}

function approve(root: string, tsvPath: string, dryRun = false) {
  return runApprove({ root, tsvPath, dryRun })
}

function questionsOf(root: string): { id: string; text: string; stars: number }[] {
  const path = join(root, 'src', 'data', 'questions', 'ikimono.json')
  return existsSync(path) ? JSON.parse(readFileSync(path, 'utf8')) : []
}

function ledgerOf(
  root: string,
): Record<string, { status: string; id: string | null; note: string }> {
  const path = join(root, 'content', 'approved.json')
  return existsSync(path) ? JSON.parse(readFileSync(path, 'utf8')) : {}
}

/** src/data と content/approved.json の中身（書き込みの有無を比べるため） */
function snapshot(root: string): string {
  const questions = join(root, 'src', 'data', 'questions')
  const files = readdirSync(questions).map((name) => readFileSync(join(questions, name), 'utf8'))
  return JSON.stringify([files, ledgerOf(root)])
}

describe('export-review', () => {
  it('BOM 付き UTF-8・CRLF で書き出し、読みやすい列と読みの列を付け、★の順に並べる', () => {
    const root = setup()
    const path = exportTsv(root)
    expect(path.endsWith(`ikimono-${DATE}.tsv`)).toBe(true)
    const bytes = readFileSync(path)
    expect([...bytes.subarray(0, 3)]).toEqual([0xef, 0xbb, 0xbf])
    expect(bytes.toString('utf8')).toContain('\r\n')
    const records = readRecords(path)
    expect(records.map((r) => r.draftId)).toEqual([
      'draft-ikimono-s02',
      'draft-ikimono-s01',
      'draft-ikimono-s03',
    ])
    const spider = records.find((r) => r.draftId === 'draft-ikimono-s01')
    expect(spider?.textPlain).toBe('クモの あしは 何本？')
    expect(spider?.choicesPlain).toBe('〇 8本 ／ × 6本 ／ × 4本 ／ × 10本')
    expect(spider?.yomi).toBe('何本=なんぼん、本=ほん、本=ぽん、昆虫=こんちゅう')
    expect(spider?.status).toBe('')
    const panda = records.find((r) => r.draftId === 'draft-ikimono-s03')
    expect(panda?.warn).toContain('まよった')
  })

  it('同じ名前があれば -2 を付け、上書きしない', () => {
    const root = setup()
    const first = exportTsv(root)
    const second = exportTsv(root)
    expect(second.endsWith(`ikimono-${DATE}-2.tsv`)).toBe(true)
    expect(existsSync(first)).toBe(true)
  })

  it('下書きにエラーがあれば、何も書かずに終了コード1', () => {
    const root = setup()
    const bad = [{ ...JSON.parse(readFileSync(sampleDrafts, 'utf8'))[0], text: '{山|やま' }]
    writeFileSync(join(root, 'content', 'drafts', 'bad.json'), JSON.stringify(bad))
    const result = runExport({ root, genre: 'ikimono', date: DATE, dryRun: false })
    expect(result.exitCode).toBe(1)
    expect(result.lines.join('\n')).toContain('draft-ikimono-s01')
    expect(readdirSync(join(root, 'content', 'review'))).toEqual([])
  })

  it('報告に、draftId ごとの自動の注記と、正解がいちばん長い問題の draftId を出す', () => {
    const root = setup()
    const extra = [
      {
        draftId: 'draft-ikimono-x01',
        genre: 'ikimono',
        stars: 3,
        text: '森に すむ いきものは？',
        correct: 'タヌキ と キツネ',
        wrong: ['クジラ', 'イルカ', 'サメ'],
        explanation: 'どちらも {森|もり}で くらすよ。',
      },
    ]
    writeFileSync(join(root, 'content', 'drafts', 'ikimono-extra.json'), JSON.stringify(extra))
    const result = runExport({ root, genre: 'ikimono', date: DATE, dryRun: true })
    expect(result.exitCode, result.lines.join('\n')).toBe(0)
    const text = result.lines.join('\n')
    expect(text).toContain('正解がいちばん長い問題: 1/4')
    // 注記の行の一部ではなく、一覧の行として出ること
    expect(result.lines).toContain('  draft-ikimono-x01')
    expect(text).toMatch(/ {2}draft-ikimono-x01 text: ふりがなのない漢字があります: 森/)
  })

  it('--dry-run は書き出さない', () => {
    const root = setup()
    const result = runExport({ root, genre: 'ikimono', date: DATE, dryRun: true })
    expect(result.exitCode).toBe(0)
    expect(readdirSync(join(root, 'content', 'review'))).toEqual([])
  })

  it('CLI として動く（--dry-run）', () => {
    const root = setup()
    const script = join(projectRoot, 'scripts', 'export-review.ts')
    // 一時フォルダから実行するので、tsx はプロジェクトの node_modules から読み込む
    const tsx = pathToFileURL(join(projectRoot, 'node_modules', 'tsx', 'dist', 'loader.mjs')).href
    const result = spawnSync(
      process.execPath,
      ['--import', tsx, script, 'ikimono', '--date', DATE, '--dry-run'],
      { cwd: root, encoding: 'utf8', timeout: 30_000 },
    )
    expect(result.stdout).toContain('3 問')
    expect(result.status).toBe(0)
  })
})

describe('approve：通し', () => {
  it('下書き → TSV → 取り込み → ID の付与。2回取り込んでも重複しない', () => {
    const root = setup()
    const tsv = exportTsv(root)
    editTsv(tsv, () => ({ status: 'OK' }))

    const first = approve(root, tsv)
    expect(first.exitCode, first.lines.join('\n')).toBe(0)
    // TSV の行の順（★の順）に ID を付ける
    expect(questionsOf(root).map((q) => q.id)).toEqual([
      'ikimono-0001',
      'ikimono-0002',
      'ikimono-0003',
    ])
    expect(ledgerOf(root)['draft-ikimono-s02']?.id).toBe('ikimono-0001')
    expect(first.lines.join('\n')).toContain('ikimono の枠の不足: ★1 あと4')

    const second = approve(root, tsv)
    expect(second.exitCode, second.lines.join('\n')).toBe(0)
    expect(second.lines.join('\n')).toContain('取り込み済みのため飛ばした: 3 問')
    expect(questionsOf(root)).toHaveLength(3)

    // 取り込んだ結果は validate-content を通る
    const report = validateContentDir(join(root, 'src', 'data'))
    expect(report.errors).toEqual([])

    // 取り込み済みの下書きは、もう書き出さない
    const again = runExport({ root, genre: 'ikimono', date: DATE, dryRun: false })
    expect(again.exitCode).toBe(1)
  })

  it('retired の ID は再利用しない（最大番号の次から付ける）', () => {
    const root = setup(['ikimono-0001', 'ikimono-0005'])
    const tsv = exportTsv(root)
    editTsv(tsv, () => ({ status: 'OK' }))
    expect(approve(root, tsv).exitCode).toBe(0)
    expect(questionsOf(root).map((q) => q.id)).toEqual([
      'ikimono-0006',
      'ikimono-0007',
      'ikimono-0008',
    ])
  })

  it('status の表記ゆれ（全角・小文字・空白）を受け付ける。空欄は未確認として飛ばす', () => {
    const root = setup()
    const tsv = exportTsv(root)
    const statuses: Record<string, string> = {
      'draft-ikimono-s01': ' ok ',
      'draft-ikimono-s02': 'ＯＫ',
      'draft-ikimono-s03': '',
    }
    editTsv(tsv, (r) => ({ status: statuses[r.draftId] ?? '' }))
    const result = approve(root, tsv)
    expect(result.exitCode, result.lines.join('\n')).toBe(0)
    expect(questionsOf(root)).toHaveLength(2)
    expect(result.lines.join('\n')).toContain('未確認（status が空欄）: 1 問')
  })

  it('FIX は TSV の値で取り込み、変わった列を表示する', () => {
    const root = setup()
    const tsv = exportTsv(root)
    editTsv(tsv, (r) =>
      r.draftId === 'draft-ikimono-s03'
        ? { status: 'FIX', stars: '1', text: 'パンダの だいこうぶつは？' }
        : { status: 'OK' },
    )
    const result = approve(root, tsv)
    expect(result.exitCode, result.lines.join('\n')).toBe(0)
    const text = result.lines.join('\n')
    expect(text).toContain('FIX draft-ikimono-s03')
    expect(text).toContain('stars: 2 → 1')
    expect(text).toContain(
      'text: パンダが おもに たべる しょくぶつは？ → パンダの だいこうぶつは？',
    )
    const panda = questionsOf(root).find((q) => q.text === 'パンダの だいこうぶつは？')
    expect(panda?.stars).toBe(1)
    expect(ledgerOf(root)['draft-ikimono-s03']?.status).toBe('FIX')
  })

  it('FIX で表計算ソフトの変換に見える値があれば、強い警告を出す', () => {
    const root = setup()
    const tsv = exportTsv(root)
    editTsv(tsv, (r) =>
      r.draftId === 'draft-ikimono-s02' ? { status: 'FIX', wrong1: '1/2' } : { status: '' },
    )
    const result = approve(root, tsv, true)
    expect(result.exitCode, result.lines.join('\n')).toBe(0)
    expect(result.lines.join('\n')).toContain('日付に変えられたおそれ')
  })

  it('NG は取り込まず、台帳にメモを残し、一覧を表示する。セルの中の改行は空白にする', () => {
    const root = setup()
    const tsv = exportTsv(root)
    const records = readRecords(tsv)
    // 表計算ソフトが、改行を含む note を引用符で囲んで書き出した形
    const lines = readFileSync(tsv, 'utf8').split('\r\n')
    const target = records.findIndex((r) => r.draftId === 'draft-ikimono-s01')
    const line = lines[target + 1]
    if (line === undefined) throw new Error('行がありません')
    const cells = line.split('\t')
    cells[1] = 'NG'
    cells[2] = '"こたえは\n8ほん で あってるけど ""なんぼん"" の よみが へん"'
    lines[target + 1] = cells.join('\t')
    writeFileSync(tsv, lines.join('\r\n'))

    const result = approve(root, tsv)
    expect(result.exitCode, result.lines.join('\n')).toBe(0)
    const entry = ledgerOf(root)['draft-ikimono-s01']
    expect(entry?.status).toBe('NG')
    expect(entry?.id).toBeNull()
    expect(entry?.note).toBe('こたえは 8ほん で あってるけど "なんぼん" の よみが へん')
    expect(result.lines.join('\n')).toContain('NG draft-ikimono-s01')
    expect(questionsOf(root)).toEqual([])
  })

  it('BOM なし・LF の TSV も読める', () => {
    const root = setup()
    const tsv = exportTsv(root)
    editTsv(tsv, () => ({ status: 'OK' }))
    const text = readFileSync(tsv, 'utf8').replace(/^﻿/u, '').replace(/\r\n/gu, '\n')
    writeFileSync(tsv, text)
    expect(approve(root, tsv).exitCode).toBe(0)
    expect(questionsOf(root)).toHaveLength(3)
  })

  it('--dry-run は書き込まない', () => {
    const root = setup()
    const tsv = exportTsv(root)
    editTsv(tsv, () => ({ status: 'OK' }))
    const before = snapshot(root)
    const result = approve(root, tsv, true)
    expect(result.exitCode).toBe(0)
    expect(result.lines.join('\n')).toContain('取り込む: 3 問')
    expect(snapshot(root)).toBe(before)
  })
})

describe('approve：エラーなら何も書かない', () => {
  const cases: readonly [string, (r: TsvRecord) => Partial<TsvRecord>, string][] = [
    [
      'OK の行で★だけが変わった',
      (r) => ({ status: 'OK', stars: r.draftId === 'draft-ikimono-s01' ? '1' : r.stars }),
      'FIX にしてください',
    ],
    [
      'OK の行で本体が変わった（表計算ソフトの変換や FIX の付け忘れ）',
      (r) => ({ status: 'OK', wrong3: r.draftId === 'draft-ikimono-s02' ? '2026/12/8' : r.wrong3 }),
      'OK なのに、下書きと違う列があります（wrong3）',
    ],
    [
      '読みやすい列だけを直した',
      (r) =>
        r.draftId === 'draft-ikimono-s01'
          ? { status: 'FIX', textPlain: 'クモの あしは なんぼん？' }
          : { status: 'OK' },
      '読みやすい列は、直しても取り込まれません',
    ],
    [
      'FIX なのに何も変わっていない',
      (r) => ({ status: r.draftId === 'draft-ikimono-s01' ? 'FIX' : 'OK' }),
      '下書きから変わっていません',
    ],
    ['知らない status', () => ({ status: 'まる' }), 'status は'],
    [
      '★が範囲外',
      (r) => ({ status: 'FIX', stars: r.draftId === 'draft-ikimono-s01' ? '6' : r.stars }),
      'stars が',
    ],
    ['知らない flags', () => ({ status: 'FIX', flags: 'noRuby' }), '知らない flags'],
    [
      'FIX の値がふりがな記法の誤り',
      (r) =>
        r.draftId === 'draft-ikimono-s01'
          ? { status: 'FIX', text: '{何本|なんぼん' }
          : { status: 'OK' },
      'ふりがな記法の誤り',
    ],
    [
      '下書きにない draftId',
      (r) => ({
        status: 'OK',
        draftId: r.draftId === 'draft-ikimono-s01' ? 'draft-ikimono-zzz' : r.draftId,
      }),
      '下書きが content/drafts にありません',
    ],
  ]

  for (const [label, edit, expected] of cases) {
    it(label, () => {
      const root = setup()
      const tsv = exportTsv(root)
      editTsv(tsv, edit)
      const before = snapshot(root)
      const result = approve(root, tsv)
      expect(result.exitCode).toBe(1)
      expect(result.lines.join('\n')).toContain(expected)
      expect(result.lines.join('\n')).toContain('何も書き込んでいません')
      expect(snapshot(root)).toBe(before)
    })
  }

  it('UTF-8 として読めない TSV（Shift_JIS）', () => {
    const root = setup()
    const tsv = join(root, 'content', 'review', 'sjis.tsv')
    writeFileSync(tsv, new Uint8Array([0x82, 0xa0, 0x09, 0x82, 0xa2, 0x0d, 0x0a]))
    const result = approve(root, tsv)
    expect(result.exitCode).toBe(1)
    expect(result.lines.join('\n')).toContain('UTF-8 として読めません')
    expect(existsSync(join(root, 'content', 'approved.json'))).toBe(false)
  })

  it('TSV の中で draftId が重複している', () => {
    const root = setup()
    const tsv = exportTsv(root)
    const records = readRecords(tsv).map((r) => makeRecord((c) => (c === 'status' ? 'OK' : r[c])))
    const first = records[0]
    if (first === undefined) throw new Error('行がありません')
    writeFileSync(tsv, encodeTsv([...records, first]))
    const result = approve(root, tsv)
    expect(result.exitCode).toBe(1)
    expect(result.lines.join('\n')).toContain('重複')
  })

  it('下書きのファイルをまたいで draftId が重複している', () => {
    const root = setup()
    const tsv = exportTsv(root)
    editTsv(tsv, () => ({ status: 'OK' }))
    copyFileSync(sampleDrafts, join(root, 'content', 'drafts', 'copy.json'))
    const result = approve(root, tsv)
    expect(result.exitCode).toBe(1)
    expect(result.lines.join('\n')).toContain('両方にあります')
  })
})

describe('approve：書き込みの途中で止まった場合（C12）', () => {
  it('台帳にある ID が問題のファイルにない（問題を書く前に止まった）なら、止まって知らせる', () => {
    const root = setup()
    const tsv = exportTsv(root)
    editTsv(tsv, () => ({ status: 'OK' }))
    expect(approve(root, tsv).exitCode).toBe(0)
    writeFileSync(join(root, 'src', 'data', 'questions', 'ikimono.json'), '[]')
    const result = approve(root, tsv)
    expect(result.exitCode).toBe(1)
    expect(result.lines.join('\n')).toContain('食い違っています')
  })

  it('問題は書いたが台帳を書く前に止まったなら、二重の取り込みを問題文の重複で止める', () => {
    const root = setup()
    const tsv = exportTsv(root)
    editTsv(tsv, () => ({ status: 'OK' }))
    expect(approve(root, tsv).exitCode).toBe(0)
    rmSync(join(root, 'content', 'approved.json'))
    const result = approve(root, tsv)
    expect(result.exitCode).toBe(1)
    expect(result.lines.join('\n')).toContain('と同じです（二重に取り込もうとしていないか')
    expect(questionsOf(root)).toHaveLength(3)
  })
})

describe('approve：実装レビューで挙がった場面', () => {
  it('既存の問題があれば、その次の番号から付ける', () => {
    const root = setup()
    const existing = {
      id: 'ikimono-0003',
      genre: 'ikimono',
      stars: 3,
      text: 'すでに ある もんだい',
      correct: 'あ',
      wrong: ['い', 'う', 'え'],
      explanation: 'かいせつ',
    }
    writeFileSync(
      join(root, 'src', 'data', 'questions', 'ikimono.json'),
      JSON.stringify([existing]),
    )
    const tsv = exportTsv(root)
    editTsv(tsv, () => ({ status: 'OK' }))
    expect(approve(root, tsv).exitCode).toBe(0)
    expect(questionsOf(root).map((q) => q.id)).toEqual([
      'ikimono-0003',
      'ikimono-0004',
      'ikimono-0005',
      'ikimono-0006',
    ])
  })

  it('FIX で本体と読みやすい列を両方そろえて直した行は通る', () => {
    const root = setup()
    const tsv = exportTsv(root)
    editTsv(tsv, (r) =>
      r.draftId === 'draft-ikimono-s02'
        ? { status: 'FIX', text: 'カエルの こどもは？', textPlain: 'カエルの こどもは？' }
        : { status: 'OK' },
    )
    const result = approve(root, tsv)
    expect(result.exitCode, result.lines.join('\n')).toBe(0)
    expect(questionsOf(root).map((q) => q.text)).toContain('カエルの こどもは？')
  })

  it('NG にした下書きを同じ draftId で出し直すと、取り込まずに「新しい draftId で」と知らせる', () => {
    const root = setup()
    const tsv = exportTsv(root)
    editTsv(tsv, (r) => ({ status: r.draftId === 'draft-ikimono-s01' ? 'NG' : 'OK' }))
    expect(approve(root, tsv).exitCode).toBe(0)
    editTsv(tsv, () => ({ status: 'OK' }))
    const result = approve(root, tsv)
    expect(result.exitCode).toBe(0)
    expect(result.lines.join('\n')).toContain('NG として記録済みのため飛ばした: 1 問')
    expect(questionsOf(root)).toHaveLength(2)
    // export-review も、台帳にある下書きを飛ばしたことを知らせる
    const again = runExport({ root, genre: 'ikimono', date: DATE, dryRun: true })
    expect(again.lines.join('\n')).toContain('うち NG 1 問')
  })

  it('閉じていない引用符がある TSV はエラー（後ろの行が黙って消えない）', () => {
    const root = setup()
    const tsv = exportTsv(root)
    editTsv(tsv, () => ({ status: 'OK' }))
    const text = readFileSync(tsv, 'utf8')
    const broken = text.replace('\tOK\t\t', '\tOK\t"メモ\t')
    expect(broken).not.toBe(text)
    writeFileSync(tsv, broken)
    const result = approve(root, tsv)
    expect(result.exitCode).toBe(1)
    expect(result.lines.join('\n')).toContain('引用符')
    expect(questionsOf(root)).toEqual([])
  })

  it('書き出した後で下書きのふりがな記法が壊れても、例外で落ちずにエラーを返す', () => {
    const root = setup()
    const tsv = exportTsv(root)
    editTsv(tsv, () => ({ status: 'OK' }))
    const draftPath = join(root, 'content', 'drafts', 'ikimono-sample.json')
    const [first, ...rest] = DraftFileSchema.parse(JSON.parse(readFileSync(draftPath, 'utf8')))
    if (first === undefined) throw new Error('下書きがありません')
    writeFileSync(draftPath, JSON.stringify([{ ...first, text: '{何本|なんぼん' }, ...rest]))
    const result = approve(root, tsv)
    expect(result.exitCode).toBe(1)
    expect(result.lines.join('\n')).toContain('下書き（drafts/ikimono-sample.json）のふりがな記法')
  })

  it('ほかのジャンルの壊れた下書きは、書き出しを止めない（知らせるだけ）', () => {
    const root = setup()
    writeFileSync(join(root, 'content', 'drafts', 'rika-wip.json'), '[{"draftId": "draft-x"}]')
    const result = runExport({ root, genre: 'ikimono', date: DATE, dryRun: true })
    expect(result.exitCode, result.lines.join('\n')).toBe(0)
    expect(result.lines.join('\n')).toContain('drafts/rika-wip.json')
    // 同じジャンルの壊れた下書きは止める
    writeFileSync(join(root, 'content', 'drafts', 'ikimono-wip.json'), '[{"draftId": "draft-y"}]')
    expect(runExport({ root, genre: 'ikimono', date: DATE, dryRun: true }).exitCode).toBe(1)
  })

  it('ジャンルの分からない名前の壊れた下書きは、書き出しを止める（黙って抜けないように）', () => {
    const root = setup()
    writeFileSync(join(root, 'content', 'drafts', 'batch2.json'), '[{"draftId": "draft-z"}]')
    const result = runExport({ root, genre: 'ikimono', date: DATE, dryRun: true })
    expect(result.exitCode).toBe(1)
    expect(result.lines.join('\n')).toContain('<ジャンル>-<内容>.json')
  })

  it('台帳の中で同じ ID が2回出てきたら止める', () => {
    const root = setup()
    const tsv = exportTsv(root)
    editTsv(tsv, () => ({ status: 'OK' }))
    expect(approve(root, tsv).exitCode).toBe(0)
    const ledger = ledgerOf(root)
    const first = ledger['draft-ikimono-s02']
    if (first === undefined) throw new Error('台帳にありません')
    ledger['draft-ikimono-s01'] = { ...first }
    writeFileSync(join(root, 'content', 'approved.json'), JSON.stringify(ledger))
    const result = approve(root, tsv)
    expect(result.exitCode).toBe(1)
    expect(result.lines.join('\n')).toContain('台帳の中で重複')
  })
})
