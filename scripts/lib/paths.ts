// プロジェクトの中での置き場所（root からの相対パス。区切りは /）。

export const PATHS = {
  data: 'src/data',
  questions: 'src/data/questions',
  drafts: 'content/drafts',
  review: 'content/review',
  ledger: 'content/approved.json',
} as const

export function questionFilePath(genre: string): string {
  return `${PATHS.questions}/${genre}.json`
}
