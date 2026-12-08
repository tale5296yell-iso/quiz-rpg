// 開発用のパラメータ（開発ビルドだけ。M3 の 2.10・design.md 10章）。
// ?seed=N：エリアに入るときのシードを N + eventSeq にする（D11）
// ?debug：開発用パネル
// ?art：絵の確認の画面（M8 の D9）
// ?content=fixtures・?content=fixtures-sparse：本番の問題の代わりに fixtures で遊ぶ（D13）

export type ContentSource = 'production' | 'fixtures-full' | 'fixtures-sparse'

export type DevParams = {
  readonly seed: number | null
  readonly debug: boolean
  /** 絵の確認の画面 */
  readonly art: boolean
  readonly content: ContentSource
}

export const NO_DEV_PARAMS: DevParams = {
  seed: null,
  debug: false,
  art: false,
  content: 'production',
}

/** URL のパラメータを読む。開発ビルドでなければ、いつも NO_DEV_PARAMS */
export function parseDevParams(search: string, isDev: boolean): DevParams {
  if (!isDev) return NO_DEV_PARAMS
  const params = new URLSearchParams(search)
  const seedText = params.get('seed')
  const seed = seedText !== null && /^\d+$/.test(seedText) ? Number(seedText) : null
  const content = params.get('content')
  return {
    seed: seed !== null && Number.isSafeInteger(seed) ? seed : null,
    debug: params.has('debug'),
    art: params.has('art'),
    content:
      content === 'fixtures'
        ? 'fixtures-full'
        : content === 'fixtures-sparse'
          ? 'fixtures-sparse'
          : 'production',
  }
}
