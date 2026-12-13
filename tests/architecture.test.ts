// プロジェクトの構造のルールを守っているかを確かめる（design.md 8.2・9.4、CLAUDE.md）。
// - src/game/ は「決定的な純粋関数」。React・Dexie・DOM・時刻・乱数に依存しない。src/data からは型だけを受け取る
// - コンテンツの JSON を読むのは src/data/load.ts だけ
// - src/data/ の load.ts 以外は、Vite にも fs にも依存しない（scripts からも使うため）
// DOM の API などは、tsconfig.game.json（lib に DOM を入れない）が型チェックで防ぐ。ここでは型では防げないものを見る。

import { readdirSync, readFileSync, statSync } from 'node:fs'
import { join, relative, resolve } from 'node:path'
import { describe, expect, it } from 'vitest'

const srcDir = resolve(import.meta.dirname, '..', 'src')
const gameDir = join(srcDir, 'game')
const dataDir = join(srcDir, 'data')
const loadFile = join(dataDir, 'load.ts')

/** import する先の書き方（静的 import・副作用だけの import・動的 import・export from） */
const IMPORT_FROM = String.raw`(?:\bfrom\s+|\bimport\s*\(?\s*)['"]`

function importOf(target: string): RegExp {
  return new RegExp(`${IMPORT_FROM}${target}`)
}

const FORBIDDEN: readonly { readonly pattern: RegExp; readonly reason: string }[] = [
  { pattern: /\bMath\.random\b/, reason: 'Math.random（乱数は rngState から引く）' },
  { pattern: /\bDate\.now\b/, reason: 'Date.now（時刻は引数で受け取る）' },
  { pattern: /\bnew\s+Date\b/, reason: 'new Date（時刻は引数で受け取る）' },
  { pattern: /\bcrypto\b/, reason: 'crypto（ID は引数で受け取る）' },
  { pattern: /\bperformance\b/, reason: 'performance（時刻は引数で受け取る）' },
  { pattern: /\blocalStorage\b/, reason: 'localStorage（保存は src/db の責任）' },
  {
    pattern: importOf(String.raw`(?:react|react-dom|dexie)(?:\/[^'"]*)?['"]`),
    reason: 'React・Dexie の import',
  },
  {
    pattern: importOf(String.raw`@\/(?:db|ui)(?:\/[^'"]*)?['"]`),
    reason: 'src/db・src/ui の import',
  },
  {
    pattern: importOf(String.raw`(?:\.\.\/)+(?:db|ui)(?:\/[^'"]*)?['"]`),
    reason: 'src/db・src/ui の import',
  },
]

/** src/data を指す import 先 */
const DATA_PATH = String.raw`(?:@\/|(?:\.\.\/)+)data\/[^'"]*`
/** 文単位の import・export from（複数行にまたがってよい）。2番目のグループが type */
const DATA_STATEMENT = new RegExp(
  String.raw`\b(import|export)\s+(type\s+)?(?:[^'";]*?\s*from\s*)?['"]${DATA_PATH}['"]`,
  'gs',
)
/** 動的 import（型の位置の import('...') を含む） */
const DATA_DYNAMIC = new RegExp(String.raw`^(.*)\bimport\s*\(\s*['"]${DATA_PATH}['"]`, 'gm')

/** src/data から、型以外のものを import していないか（src/game のロジックはコンテンツを ctx で受け取る） */
function findValueDataImports(code: string): string[] {
  const found: string[] = []
  for (const match of code.matchAll(DATA_STATEMENT)) {
    if (match[2] === undefined) found.push(match[0])
  }
  for (const match of code.matchAll(DATA_DYNAMIC)) {
    // `type X = import('../data/schema.ts').Question` のような、型の位置だけを許す
    if (!/^\s*(?:export\s+)?type\s/.test(match[1] ?? '')) found.push(match[0])
  }
  return found
}

/** balance.ts 以外で BALANCE を使っていないか（ロジックは ctx で Balance 型の値を受け取る） */
const BALANCE_VALUE = /\bBALANCE\b/

/** import.meta.glob と JSON の import（コンテンツの読み込み口は load.ts だけ） */
const CONTENT_LOADING = [/\bimport\.meta\.glob\b/, importOf(String.raw`[^'"]*\.json['"]`)]

/** Vite・fs への依存（src/data の load.ts 以外では使わない） */
const RUNTIME_DEPENDENT = [/\bimport\.meta\b/, importOf('node:')]

/**
 * 行全体がコメントの行だけを取り除く（コメントの中の単語で誤検出しないように）。
 * 行末のコメントや文字列の中の記号は解釈しない（取り除きすぎて違反を見逃さないように）。
 * そのため、検査の対象のファイルでは、行末のコメントに禁止した単語を書かない。
 */
function stripCommentLines(source: string): string {
  return source
    .split('\n')
    .filter((line) => !/^\s*(\/\/|\/\*|\*)/.test(line))
    .join('\n')
}

function findViolations(source: string): string[] {
  const code = stripCommentLines(source)
  const reasons = FORBIDDEN.filter(({ pattern }) => pattern.test(code)).map(({ reason }) => reason)
  if (findValueDataImports(code).length > 0) {
    reasons.push('src/data からの、型以外の import（コンテンツは ctx で受け取る）')
  }
  return reasons
}

function listFiles(dir: string): string[] {
  const found: string[] = []
  for (const name of readdirSync(dir)) {
    const path = join(dir, name)
    if (statSync(path).isDirectory()) {
      found.push(...listFiles(path))
    } else {
      found.push(path)
    }
  }
  return found
}

const isTest = (file: string) => /\.test\.tsx?$/.test(file)
const isSource = (file: string) => /\.tsx?$/.test(file) && !isTest(file)
const gameSources = listFiles(gameDir).filter(isSource)
const srcSources = listFiles(srcDir).filter(isSource)
const dataSources = listFiles(dataDir).filter(isSource)

function codeOf(file: string): string {
  return stripCommentLines(readFileSync(file, 'utf8'))
}

describe('src/game のルール', () => {
  it('禁止したものを使っていない', () => {
    const violations = gameSources.flatMap((file) =>
      findViolations(readFileSync(file, 'utf8')).map(
        (reason) => `${relative(gameDir, file)}: ${reason}`,
      ),
    )
    expect(violations).toEqual([])
  })

  it('JSX（.tsx）のファイルがない（JSX は react/jsx-runtime を自動で import するため）', () => {
    const tsx = listFiles(gameDir).filter((file) => file.endsWith('.tsx'))
    expect(tsx.map((file) => relative(gameDir, file))).toEqual([])
  })

  it('balance.ts 以外で BALANCE を使っていない（import type { Balance } はよい）', () => {
    const users = gameSources
      .filter((file) => !file.endsWith('balance.ts'))
      .filter((file) => BALANCE_VALUE.test(codeOf(file)))
      .map((file) => relative(gameDir, file))
    expect(users).toEqual([])
  })

  it('敵の素の HP・攻撃力（monster.hp・.attack）を読むのは enemy.ts と parseContent.ts だけ（難易度の倍率を通す。M19 の D13）', () => {
    const RAW_STATS = /\b(monster|boss|rare|enemy)\??\.(hp|attack)\b/
    const allowed = ['src/game/enemy.ts', 'src/data/parseContent.ts']
    const readers = srcSources
      .map((file) => relative(resolve('.'), file).replaceAll('\\', '/'))
      .filter((file) => !allowed.includes(file))
      .filter((file) => RAW_STATS.test(codeOf(file)))
    expect(readers).toEqual([])
  })
})

describe('コンテンツの読み込み口', () => {
  it('import.meta.glob と JSON の import を使うのは src/data/load.ts だけ', () => {
    const users = srcSources
      .filter((file) => file !== loadFile)
      .filter((file) => CONTENT_LOADING.some((pattern) => pattern.test(codeOf(file))))
      .map((file) => relative(srcDir, file))
    expect(users).toEqual([])
  })

  it('src/data の load.ts 以外は、import.meta と node: を使わない（Vite にも fs にも依存しない）', () => {
    const users = dataSources
      .filter((file) => file !== loadFile)
      .filter((file) => RUNTIME_DEPENDENT.some((pattern) => pattern.test(codeOf(file))))
      .map((file) => relative(srcDir, file))
    expect(users).toEqual([])
  })
})

// ── 画面（M3 の 2.11） ──

const uiDir = join(srcDir, 'ui')
const devDir = join(srcDir, 'dev')
const textDir = join(srcDir, 'text')
const appFile = join(srcDir, 'App.tsx')

/** 純粋であるべき画面のロジック（時刻・乱数・ID・保存・React に依存しない） */
const PURE_UI_FILES = [
  ...listFiles(join(uiDir, 'state')),
  ...listFiles(join(uiDir, 'view')),
  join(uiDir, 'effects', 'timeline.ts'),
  join(uiDir, 'effects', 'playback.ts'),
  join(uiDir, 'playtest', 'log.ts'),
  join(devDir, 'debugOps.ts'),
  join(devDir, 'devParams.ts'),
  join(srcDir, 'story', 'handwriting.ts'),
  join(srcDir, 'story', 'sceneSteps.ts'),
].filter(isSource)

const PURE_UI_FORBIDDEN = FORBIDDEN.filter(({ reason }) => !reason.startsWith('src/db・src/ui'))

/** src/dev を指す import（静的・動的） */
const DEV_IMPORT = importOf(String.raw`(?:@\/|(?:\.\.?\/)+)dev\/[^'"]*['"]`)
const DEV_STATIC_IMPORT = /\b(?:import|export)\b[^;()]*?\bfrom\s*['"](?:@\/|(?:\.\.?\/)+)dev\//
const REACT_IMPORT = importOf(String.raw`react(?:-dom)?(?:\/[^'"]*)?['"]`)

describe('画面のルール', () => {
  it('純粋な画面のロジックは、時刻・乱数・ID・保存・React に依存しない', () => {
    const violations = PURE_UI_FILES.flatMap((file) => {
      const code = codeOf(file)
      return PURE_UI_FORBIDDEN.filter(({ pattern }) => pattern.test(code)).map(
        ({ reason }) => `${relative(srcDir, file)}: ${reason}`,
      )
    })
    expect(violations).toEqual([])
  })

  it('src/dev の外から src/dev を import するのは、App.tsx の動的 import だけ', () => {
    const users = srcSources
      .filter((file) => !file.startsWith(devDir))
      .filter((file) => {
        const code = codeOf(file)
        if (!DEV_IMPORT.test(code)) return false
        return file !== appFile || DEV_STATIC_IMPORT.test(code)
      })
      .map((file) => relative(srcDir, file))
    expect(users).toEqual([])
  })

  it('src/text は React を import しない', () => {
    const users = listFiles(textDir)
      .filter(isSource)
      .filter((file) => REACT_IMPORT.test(codeOf(file)))
      .map((file) => relative(srcDir, file))
    expect(users).toEqual([])
  })

  it('src/dev の import を見つけられる（静的 import は App.tsx でも違反）', () => {
    expect(DEV_IMPORT.test("const m = await import('./dev/devParams.ts')")).toBe(true)
    expect(DEV_IMPORT.test("import { x } from '../../dev/debugOps.ts'")).toBe(true)
    expect(DEV_STATIC_IMPORT.test("import { x } from './dev/debugOps.ts'")).toBe(true)
    expect(DEV_STATIC_IMPORT.test("const m = await import('./dev/devParams.ts')")).toBe(false)
    expect(DEV_IMPORT.test("import { x } from './device/ids.ts'")).toBe(false)
  })
})

// ── 物語（M22 の D1） ──

const storyDir = join(srcDir, 'story')
const STORY_TEXT_FILES = ['story.ts', 'storyZukan.ts'].map((name) => join(textDir, name))
/** 物語の実体（src/story・src/text/story*.ts）を指す import */
const STORY_IMPORT = importOf(
  String.raw`(?:@\/|(?:\.\.?\/)+)(?:[\w-]+\/)*(?:story\/(?!types)[^'"]*|story|storyZukan)(?:\.tsx?)?['"]`,
)
const STORY_STATIC_IMPORT =
  /\b(?:import|export)\b[^;()]*?\bfrom\s*['"](?:@\/|(?:\.\.?\/)+)(?:story\/|text\/story)/

describe('物語のルール（本番に入れない）', () => {
  it('物語の部品と文を import するのは、src/story・src/dev と、App.tsx の動的 import だけ', () => {
    const users = srcSources
      .filter((file) => !file.startsWith(storyDir) && !file.startsWith(devDir))
      .filter((file) => !STORY_TEXT_FILES.includes(file))
      .filter((file) => {
        const code = codeOf(file)
        if (!STORY_IMPORT.test(code)) return false
        return file !== appFile || STORY_STATIC_IMPORT.test(code)
      })
      .map((file) => relative(srcDir, file))
    expect(users).toEqual([])
  })

  it('物語の印（VITE_STORY）を読むのは App.tsx だけ', () => {
    const users = srcSources
      .filter((file) => !file.endsWith('.d.ts') && codeOf(file).includes('VITE_STORY'))
      .map((file) => relative(srcDir, file))
    expect(users).toEqual(['App.tsx'])
  })

  it('物語の import を見つけられる（型だけのファイルは見のがす）', () => {
    expect(STORY_IMPORT.test("const m = await import('./story/index.tsx')")).toBe(true)
    expect(STORY_IMPORT.test("import { x } from '../../text/story.ts'")).toBe(true)
    expect(STORY_IMPORT.test("import { x } from '../text/storyZukan.ts'")).toBe(true)
    expect(STORY_IMPORT.test("import type { StoryUi } from '../story/types.ts'")).toBe(false)
    expect(STORY_IMPORT.test("import { x } from '../view/storyView.ts'")).toBe(false)
    expect(STORY_STATIC_IMPORT.test("import { storyUi } from './story/index.tsx'")).toBe(true)
  })
})

// ── 保存（M4 の 2.1・C13） ──

const dbDir = join(srcDir, 'db')
const DEXIE_IMPORT = importOf(String.raw`dexie(?:\/[^'"]*)?['"]`)
const UI_IMPORT = importOf(String.raw`(?:@\/|(?:\.\.\/)+)ui\/[^'"]*['"]`)
/** src/db の純粋なファイル（時刻・乱数・ID・ブラウザに依存しない） */
const PURE_DB_FILES = ['migrate.ts', 'decode.ts', 'exportImport.ts'].map((name) =>
  join(dbDir, name),
)
const PURE_DB_FORBIDDEN = FORBIDDEN.filter(
  ({ reason }) => !reason.startsWith('src/db・src/ui') && !reason.startsWith('React・Dexie'),
)

describe('保存のルール', () => {
  it('dexie を import するのは src/db だけ', () => {
    const users = srcSources
      .filter((file) => !file.startsWith(dbDir))
      .filter((file) => DEXIE_IMPORT.test(codeOf(file)))
      .map((file) => relative(srcDir, file))
    expect(users).toEqual([])
  })

  it('src/db は src/ui を import しない', () => {
    const users = listFiles(dbDir)
      .filter(isSource)
      .filter((file) => UI_IMPORT.test(codeOf(file)))
      .map((file) => relative(srcDir, file))
    expect(users).toEqual([])
  })

  it('src/db の純粋なファイルは、時刻・乱数・ID・Dexie に依存しない', () => {
    const violations = PURE_DB_FILES.flatMap((file) => {
      const code = codeOf(file)
      const found = PURE_DB_FORBIDDEN.filter(({ pattern }) => pattern.test(code)).map(
        ({ reason }) => `${relative(srcDir, file)}: ${reason}`,
      )
      return DEXIE_IMPORT.test(code) ? [...found, `${relative(srcDir, file)}: dexie`] : found
    })
    expect(violations).toEqual([])
  })

  it('検査が import を見つけられる', () => {
    expect(DEXIE_IMPORT.test("import Dexie from 'dexie'")).toBe(true)
    expect(UI_IMPORT.test("import { x } from '../ui/state/appState.ts'")).toBe(true)
    expect(UI_IMPORT.test("import { x } from './uiThing.ts'")).toBe(false)
  })
})

describe('絵の加工のルール（M8 の C6）', () => {
  it('sharp を import するのは、手で回す絵のスクリプト（scripts/art.ts、メモの字の scripts/memo-ink.ts（M22）、PWA のアイコンの scripts/pwa-icons.ts（M18））だけ（pnpm check とテストは sharp を読まない）', () => {
    const root = resolve(import.meta.dirname, '..')
    const files = ['src', 'scripts', 'tests'].flatMap((dir) =>
      listFiles(join(root, dir)).filter((file) => /\.tsx?$/.test(file)),
    )
    const sharp = importOf(`sharp['"]`)
    const importers = files
      .filter((file) => sharp.test(codeOf(file)))
      .map((file) => relative(root, file).replaceAll('\\', '/'))
    expect(importers).toEqual(['scripts/art.ts', 'scripts/memo-ink.ts', 'scripts/pwa-icons.ts'])
  })
})

describe('検査そのもの', () => {
  it('違反を見つけられる', () => {
    const cases = [
      'const x = Math.random()',
      'const t = Date.now()',
      'const d = new Date()',
      'const d = new Date',
      'const id = crypto.randomUUID()',
      'const { randomUUID } = globalThis.crypto',
      'const t = performance.now()',
      "import { useState } from 'react'",
      "import 'react-dom/client'",
      "const m = await import('dexie')",
      "export { db } from '@/db/db.ts'",
      "import { db } from '../db/db.ts'",
      "import { loadContent } from '../data/load.ts'",
      "import { loadContent } from '@/data/load'",
      "import { parseContent } from '@/data/parseContent.ts'",
      "import { type Question } from '../data/schema.ts'",
      "import {\n  QuestionSchema,\n  type Question,\n} from '../data/schema.ts'",
      "import '../data/schema.ts'",
      "export * from '../data/schema.ts'",
      "const m = await import('../data/schema.ts')",
    ]
    for (const source of cases) {
      expect(findViolations(source), source).toHaveLength(1)
    }
  })

  it('文字列の中の // や /* */ で、後ろの違反を見逃さない', () => {
    expect(findViolations("const sep = 'a // b'; const r = Math.random()")).toHaveLength(1)
    expect(findViolations("const a = '/*'; const r = Math.random(); const b = '*/'")).toHaveLength(
      1,
    )
  })

  it('行全体がコメントの行は違反にしない', () => {
    expect(findViolations('// Math.random は使わない\nconst a = 1')).toEqual([])
    expect(findViolations('/**\n * Date.now に依存しない\n */\nconst b = 2')).toEqual([])
  })

  it('許される import は違反にしない', () => {
    const allowed = [
      "import { at } from './array.ts'",
      "import type { Balance } from './balance.ts'",
      "import type { Question } from '../data/schema.ts'",
      "import type {\n  Content,\n  Question,\n} from '@/data/schema.ts'",
      "export type { Question } from '../data/schema.ts'",
      "type Q = import('../data/schema.ts').Question",
      "export type C = import('../data/schema.ts').Content",
    ]
    for (const source of allowed) {
      expect(findViolations(source), source).toEqual([])
    }
  })

  it('コンテンツの読み込みと、Vite・fs への依存を見つけられる', () => {
    const loading = [
      "const m = import.meta.glob('./questions/*.json')",
      "import monsters from './monsters.json'",
      "const a = await import('./areas.json')",
    ]
    for (const source of loading) {
      expect(
        CONTENT_LOADING.some((pattern) => pattern.test(source)),
        source,
      ).toBe(true)
    }
    for (const source of ["import { readFileSync } from 'node:fs'", 'const u = import.meta.url']) {
      expect(
        RUNTIME_DEPENDENT.some((pattern) => pattern.test(source)),
        source,
      ).toBe(true)
    }
    expect(CONTENT_LOADING.some((pattern) => pattern.test("import { z } from 'zod'"))).toBe(false)
  })
})

describe('ステージの番号（M21 の D2）', () => {
  it('run.stageIndex を読むのは stages.ts の stageNumber だけ（修行では番号がないため）', () => {
    const pattern = /\brun\??\.stageIndex\b/
    const found = listFiles(srcDir)
      .filter((file) => /\.tsx?$/.test(file) && !isTest(file))
      .filter((file) => pattern.test(stripCommentLines(readFileSync(file, 'utf8'))))
      .map((file) => relative(srcDir, file).replaceAll('\\', '/'))
    expect(found).toEqual(['game/stages.ts'])
  })
})
