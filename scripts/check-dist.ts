// pnpm check の最後に、ビルド結果（dist）を検査する（M3 の 2.10）。判定は scripts/lib/check-dist.ts。
// エラーがあれば終了コード1。

import { createHash } from 'node:crypto'
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs'
import { join, relative, resolve } from 'node:path'
import {
  checkDist,
  DEV_MARKERS,
  type DistFile,
  FIXTURE_PATH_MARKER,
  MEDIA_EXTENSIONS,
  STORY_MARKERS,
  TEST_ONLY_MARKERS,
} from './lib/check-dist.ts'
import { isDirectRun } from './lib/cli.ts'
import { PATHS } from './lib/paths.ts'
import {
  DEFERRED_BGM_BASENAMES,
  DEFERRED_MONSTER_BASENAMES,
  DEFERRED_ROUTE_BASENAMES,
  DEFERRED_STORY_BASENAMES,
  deferredMonsterAreaOf,
  PWA_MANIFEST_FILE,
  PWA_SW_FILE,
} from './lib/pwa-files.ts'

const root = resolve(import.meta.dirname, '..')
const distDir = join(root, 'dist')
const fixturesDir = join(root, 'tests', 'fixtures', 'content', 'full', 'questions')

function listFiles(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name)
    return statSync(path).isDirectory() ? listFiles(path) : [path]
  })
}

/** 問題のファイルの1問目の問題文と選択肢（なければ空） */
function firstQuestionTexts(dir: string): string[] {
  if (!existsSync(dir)) return []
  for (const file of readdirSync(dir)
    .filter((name) => name.endsWith('.json'))
    .sort()) {
    const value: unknown = JSON.parse(readFileSync(join(dir, file), 'utf8'))
    if (!Array.isArray(value)) continue
    const first: unknown = value[0]
    if (typeof first !== 'object' || first === null) continue
    const texts: string[] = []
    if ('text' in first && typeof first.text === 'string') texts.push(first.text)
    if ('correct' in first && typeof first.correct === 'string') texts.push(first.correct)
    if (texts.length > 0) return texts
  }
  return []
}

function main(): number {
  const indexPath = join(distDir, 'index.html')
  const headersPath = join(distDir, '_headers')
  if (!existsSync(indexPath)) {
    console.error('dist/index.html がありません（先に vite build を行う）')
    return 1
  }
  const files: DistFile[] = listFiles(distDir)
    .filter((path) => /\.(?:js|html)$/.test(path))
    .map((path) => ({
      path: relative(distDir, path).replaceAll('\\', '/'),
      content: readFileSync(path, 'utf8'),
    }))
  const media = listFiles(distDir)
    .filter((path) => MEDIA_EXTENSIONS.some((ext) => path.toLowerCase().endsWith(ext)))
    .map((path) => ({
      path: relative(distDir, path).replaceAll('\\', '/'),
      bytes: statSync(path).size,
    }))
  const swPath = join(distDir, PWA_SW_FILE)
  const pwa = {
    swContent: existsSync(swPath) ? readFileSync(swPath, 'utf8') : null,
    hasManifest: existsSync(join(distDir, PWA_MANIFEST_FILE)),
    allFiles: listFiles(distDir).map((path) => relative(distDir, path).replaceAll('\\', '/')),
    bytes: Object.fromEntries(
      listFiles(distDir).map((path) => [
        relative(distDir, path).replaceAll('\\', '/'),
        statSync(path).size,
      ]),
    ),
    monsters: { basenames: DEFERRED_MONSTER_BASENAMES, areaOf: deferredMonsterAreaOf },
    storyPictures: DEFERRED_STORY_BASENAMES,
    areaRoutes: DEFERRED_ROUTE_BASENAMES,
    areaBgm: DEFERRED_BGM_BASENAMES,
  }
  const fixtureMarkers = firstQuestionTexts(fixturesDir)
  if (fixtureMarkers.length === 0) {
    console.error('fixtures の問題が読めません（目印を作れない）')
    return 1
  }
  const report = checkDist({
    indexHtml: readFileSync(indexPath, 'utf8'),
    files,
    fixtureMarkers: [...fixtureMarkers, FIXTURE_PATH_MARKER],
    devMarkers: DEV_MARKERS,
    storyMarkers: STORY_MARKERS,
    testOnlyMarkers: TEST_ONLY_MARKERS,
    questionSample: firstQuestionTexts(join(root, PATHS.questions))[0] ?? null,
    headersFile: existsSync(headersPath) ? readFileSync(headersPath, 'utf8') : null,
    media,
    pwa,
  })
  for (const note of report.notes) console.log(`check-dist: ${note}`)
  // 起動ページの保存キーと取得時の検証値は、どちらも今回配る HTML に一致させる。
  const integrity = `sha256-${createHash('sha256').update(readFileSync(indexPath)).digest('base64')}`
  const entry = pwa.swContent?.match(/\{[^{}]*\burl:\s*"index\.html"[^{}]*\}/)?.[0]
  if (!entry?.includes(`integrity:"${integrity}"`) || !entry.includes(`revision:"${integrity}"`)) {
    console.error('check-dist: ✗ 起動ページの保存キーか検証値がビルド結果と一致しません')
    return 1
  }
  for (const error of report.errors) console.error(`check-dist: ✗ ${error}`)
  if (report.errors.length === 0) console.log('check-dist: 〇 ビルド結果に問題はありません')
  return report.errors.length === 0 ? 0 : 1
}

if (isDirectRun(import.meta.url)) {
  process.exitCode = main()
}
