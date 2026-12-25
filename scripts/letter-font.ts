// pnpm letter-font：手紙で使う字だけの書体を作る（M22 の D5）。
// 父の紅道と友達の佑字 肅はどちらも SIL OFL 1.1。元の書体と利用条件は content/fonts/ に置く。
// 手紙の文を直したら回す（忘れると scripts/letter-font.test.ts が落ちる）。

import { readFileSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'
import subsetFont from 'subset-font'
import { castleLetter } from '../src/story/castleScript.ts'
import { letterGlyphs } from '../src/story/handwriting.ts'
import { STORY_CHAPTERS } from '../src/text/story.ts'
import { isDirectRun } from './lib/cli.ts'

const root = resolve(import.meta.dirname, '..')
const father = resolve(root, 'content/fonts/zen-kurenaido/ZenKurenaido-Regular.ttf')
const friend = resolve(root, 'content/fonts/yujisyuku/YujiSyuku-Regular.ttf')
/** 書体のファイルごとの上限（バイト） */
export const MAX_LETTER_FONT_BYTES = 100_000

const letters = Object.values(STORY_CHAPTERS).map((c) => c.letter)
const dictated = letterGlyphs(letters.filter((letter) => letter.stage === 'friend'))
// ?story の比較ボタンでは、1〜12章の文も代筆で試せる。追加の字は開発画面だけで読む。
const extra = [...letterGlyphs(letters)].filter((ch) => !dictated.includes(ch)).join('')

export const LETTER_FONTS = [
  {
    source: father,
    file: 'src/story/assets/letter',
    chars: letterGlyphs([...letters, castleLetter]),
  },
  { source: friend, file: 'src/story/assets/letter-friend', chars: dictated },
  { source: friend, file: 'src/dev/letter-sample', chars: extra },
].map(({ source, file, chars }) => ({
  source,
  chars,
  woff2: resolve(root, `${file}.woff2`),
  glyphs: resolve(root, `${file}-glyphs.txt`),
}))

async function main(): Promise<void> {
  for (const { source, chars, woff2, glyphs } of LETTER_FONTS) {
    // 元書体に入っている利用条件と参照先も残す。
    const font = await subsetFont(readFileSync(source), chars, {
      targetFormat: 'woff2',
      preserveNameIds: [13, 14],
    })
    if (font.length > MAX_LETTER_FONT_BYTES)
      throw new Error(`${woff2} が ${font.length} バイトあります（上限 ${MAX_LETTER_FONT_BYTES}）`)
    writeFileSync(woff2, font)
    writeFileSync(glyphs, `${chars}\n`, 'utf8')
    console.log(`${woff2}：${[...chars].length} 字、${Math.round(font.length / 1000)}kB`)
  }
}

if (isDirectRun(import.meta.url)) await main()
