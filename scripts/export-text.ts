// pnpm export-text：画面の文言の一覧を docs/text-v0.1.md に書き出す（M3 の 2.12・C9）。
// ユーザーが子ども目線で確かめるための一覧。差し込み（<name> など）は、いちばん長くなる見本の値で埋める。
// 列：場所（キー）、種類、漢字モードの見え方、ふりがなの付き方、行数（ふりがな／漢字）と上限。

import { writeFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { isRubySeg, parseFurigana } from '../src/data/furigana.ts'
import { type CatalogItem, PLACEHOLDER_SAMPLES, TEXT_CATALOG } from '../src/text/catalog.ts'
import { fill } from '../src/text/entry.ts'
import { countLines, TEXT_LAYOUT } from '../src/text/layout.ts'
import { isDirectRun } from './lib/cli.ts'

const OUTPUT = 'docs/text-v0.1.md'

/** 表のセルに入れられる形にする（| と改行を逃がす） */
function cell(text: string): string {
  return text.replaceAll('|', '\\|').replaceAll('\n', ' ')
}

/** 漢字モードの見え方と、ふりがなの付き方（森（もり）の形） */
function views(text: string): { readonly kanji: string; readonly furigana: string } {
  const parsed = parseFurigana(text)
  if (!parsed.ok) return { kanji: text, furigana: text }
  return {
    kanji: parsed.segs.map((s) => (isRubySeg(s) ? s.base : s.t)).join(''),
    furigana: parsed.segs.map((s) => (isRubySeg(s) ? `${s.base}（${s.ruby}）` : s.t)).join(''),
  }
}

/** 一覧の Markdown（純粋関数） */
export function renderTextList(catalog: readonly CatalogItem[]): string {
  const lines: string[] = [
    '# 画面の文言の一覧（v0.1）',
    '',
    '`pnpm export-text` で `src/text/` から作る。手で書き換えない（文言を直すときは `src/text/` を直して、書き出し直す）。',
    '',
    '- 差し込み（名前、ダメージなど）は、いちばん長くなる見本の値で埋めている。',
    '- 「ふりがな」の列は、ふりがなモードで漢字の上に付く読みを（）で示したもの。漢字がない文言は、漢字モードと同じ。',
    '- 行数は、スマホ（幅 375px）での見込み（ふりがな／漢字）。上限を超えると `pnpm test` が失敗する。',
    '',
  ]
  let section = ''
  for (const { key, entry } of catalog) {
    const head = key.split('.')[0] ?? key
    if (head !== section) {
      if (section !== '') lines.push('')
      section = head
      lines.push(
        `## ${section}`,
        '',
        '| キー | 種類 | 漢字モード | ふりがな | 行数 |',
        '|---|---|---|---|---|',
      )
    }
    const text = fill(entry.text, PLACEHOLDER_SAMPLES)
    const { kanji, furigana } = views(text)
    const layout = TEXT_LAYOUT[entry.kind]
    const rows = `${countLines(text, layout.perLine, 'furigana')}／${countLines(text, layout.perLine, 'kanji')}（上限 ${layout.maxLines}）`
    lines.push(
      `| ${cell(key)} | ${entry.kind} | ${cell(kanji)} | ${cell(furigana === kanji ? '〃' : furigana)} | ${rows} |`,
    )
  }
  lines.push('')
  return lines.join('\n')
}

if (isDirectRun(import.meta.url)) {
  const path = resolve(import.meta.dirname, '..', OUTPUT)
  writeFileSync(path, renderTextList(TEXT_CATALOG), 'utf8')
  console.log(`${OUTPUT} に ${TEXT_CATALOG.length} 件の文言を書き出しました`)
}
