// タイトル画面の隅に出す版の文字（コミットの短い番号）

/** 版の短い番号の字数（git の短い番号と同じ） */
const SHORT_LENGTH = 7

/** コミットの番号から、画面に出す短い番号を作る */
export function versionLabel(commit: string): string {
  return commit.slice(0, SHORT_LENGTH)
}
