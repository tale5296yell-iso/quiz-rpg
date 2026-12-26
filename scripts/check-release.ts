import { pathToFileURL } from 'node:url'
import { prepareProduction } from './cloud-config.ts'
// 本番の公開の前だけ回す検査（M23 の実装レビューの必須。deploy.yml と pnpm release）。
// 章を待つエリア（STORY_PENDING_AREAS）が残っていれば止める：その間に遊んだ人は、到着・ぬしとの初めての話・
// 手紙の場面を二度と見られないため（M23 の計画レビュー E5）。仮公開（preview.yml）は止めない。

import { STORY_PENDING_AREAS } from '../src/text/story.ts'

/** 公開してよいか（止める理由の文。よければ null） */
export function releaseBlocker(pending: readonly string[]): string | null {
  return pending.length === 0
    ? null
    : `物語の章を待つエリアがあります（${pending.join('・')}）。物語の PR で src/text/story.ts の STORY_PENDING_AREAS を空にしてから公開します`
}

const blocker = releaseBlocker(STORY_PENDING_AREAS)
if (blocker === null) {
  if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url)
    prepareProduction()
  console.log('check-release: 〇 本番に公開してよい')
} else {
  console.error(`check-release: × ${blocker}`)
  process.exitCode = 1
}
