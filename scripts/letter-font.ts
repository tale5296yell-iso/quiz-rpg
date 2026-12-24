// pnpm letter-font：手紙で使う字だけの書体を作る（M22 の D5）。
// 元：content/fonts/zen-kurenaido/（Zen Kurenaido、SIL OFL 1.1）→ src/story/assets/letter.woff2 と、入っている字の一覧。
// 手紙の文を直したら回す（忘れると scripts/letter-font.test.ts が落ちる）。

import { readFileSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'
import subsetFont from 'subset-font'
import { castleLetter } from '../src/story/castleScript.ts'
import { letterGlyphs } from '../src/story/handwriting.ts'
import { STORY_CHAPTERS } from '../src/text/story.ts'
import { isDirectRun } from './lib/cli.ts'

const root = resolve(import.meta.dirname, '..')
export const LETTER_FONT = {
  source: resolve(root, 'content/fonts/zen-kurenaido/ZenKurenaido-Regular.ttf'),
  woff2: resolve(root, 'src/story/assets/letter.woff2'),
  glyphs: resolve(root, 'src/story/assets/letter-glyphs.txt'),
} as const
/** 書体のファイルの上限（バイト） */
export const MAX_LETTER_FONT_BYTES = 100_000

/** 全部の手紙で使う字 */
export function neededGlyphs(): string {
  return letterGlyphs([...Object.values(STORY_CHAPTERS).map((c) => c.letter), castleLetter])
}

async function main(): Promise<void> {
  const glyphs = neededGlyphs()
  const font = await subsetFont(readFileSync(LETTER_FONT.source), glyphs, {
    targetFormat: 'woff2',
  })
  if (font.length > MAX_LETTER_FONT_BYTES)
    throw new Error(`書体が ${font.length} バイトあります（上限 ${MAX_LETTER_FONT_BYTES}）`)
  writeFileSync(LETTER_FONT.woff2, font)
  writeFileSync(LETTER_FONT.glyphs, `${glyphs}\n`, 'utf8')
  console.log(`letter.woff2：${[...glyphs].length} 字、${Math.round(font.length / 1000)}kB`)
}

if (isDirectRun(import.meta.url)) await main()
