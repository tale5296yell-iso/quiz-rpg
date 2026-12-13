// 開発用のパラメータ（開発ビルドだけ。M3 の 2.10・design.md 10章）。
// ?seed=N：エリアに入るときのシードを N + eventSeq にする（D11）
// ?debug：開発用パネル
// ?art：絵の確認の画面（M8 の D9）
// ?story：物語の文の確認の画面（pnpm dev:story のとき。M22 の D10）
// ?content=fixtures・?content=fixtures-sparse：本番の問題の代わりに fixtures で遊ぶ（D13）
// ?autonext=N：正解の結果表示を、演出が終わって N ミリ秒で自動で［次へ］にする（M9 の D6 の試し）

export type ContentSource = 'production' | 'fixtures-full' | 'fixtures-sparse'

export type DevParams = {
  readonly seed: number | null
  readonly debug: boolean
  /** 絵の確認の画面 */
  readonly art: boolean
  /** 物語の文の確認の画面（物語を入れた版だけ。M22 の D10） */
  readonly story: boolean
  readonly content: ContentSource
  /** 正解の結果表示を自動で進めるまでのミリ秒（なければ null） */
  readonly autoNextMs: number | null
}

export const NO_DEV_PARAMS: DevParams = {
  seed: null,
  debug: false,
  art: false,
  story: false,
  content: 'production',
  autoNextMs: null,
}

/** URL のパラメータを読む。開発ビルドでなければ、いつも NO_DEV_PARAMS */
export function parseDevParams(search: string, isDev: boolean): DevParams {
  if (!isDev) return NO_DEV_PARAMS
  const params = new URLSearchParams(search)
  const seedText = params.get('seed')
  const seed = seedText !== null && /^\d+$/.test(seedText) ? Number(seedText) : null
  const content = params.get('content')
  const autoNextText = params.get('autonext')
  const autoNextMs =
    autoNextText !== null && /^\d+$/.test(autoNextText) ? Number(autoNextText) : null
  return {
    seed: seed !== null && Number.isSafeInteger(seed) ? seed : null,
    debug: params.has('debug'),
    art: params.has('art'),
    story: params.has('story'),
    content:
      content === 'fixtures'
        ? 'fixtures-full'
        : content === 'fixtures-sparse'
          ? 'fixtures-sparse'
          : 'production',
    autoNextMs: autoNextMs !== null && Number.isSafeInteger(autoNextMs) ? autoNextMs : null,
  }
}
