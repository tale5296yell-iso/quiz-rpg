// ビルド結果（dist）の検査の判定（M3 の 2.10・C4・C13）。純粋関数（ファイルの読み込みは scripts/check-dist.ts）。
// - 本番のビルドに、fixtures の問題と、開発用（src/dev）のコードが入っていない
// - 本番の問題が、index.html から読むエントリーのチャンクではなく、別のチャンクにある（design.md 9.4）

export type DistFile = { readonly path: string; readonly content: string }

/** 開発用パネル（src/dev/DebugPanel.tsx）にしかない文字列。check-dist.test.ts がパネルにあることを確かめる */
export const DEV_MARKERS: readonly string[] = ['じぶんの HP を 1', 'ボスの まえへ']

/** テストでしか使わないライブラリ（fake-indexeddb）にしかない文字列（M4 の C13） */
export const TEST_ONLY_MARKERS: readonly string[] = ['internal structured cloning algorithm']

/** fixtures のパス（import.meta.glob が本番に残ると、チャンクの中にパスが残る） */
export const FIXTURE_PATH_MARKER = 'tests/fixtures/'

/** 文字列を JavaScript の \uXXXX の形に逃がしたもの（非 ASCII の文字だけ。大文字・小文字の両方） */
function escapeNonAscii(text: string, upper: boolean): string {
  return [...text]
    .map((ch) => {
      const code = ch.codePointAt(0) ?? 0
      if (code < 0x80) return ch
      // サロゲートペアを含めて UTF-16 の単位ごとに逃がす
      return [...ch]
        .flatMap((c) => Array.from({ length: c.length }, (_, i) => c.charCodeAt(i)))
        .map((unit) => {
          const hex = unit.toString(16).padStart(4, '0')
          return `\\u${upper ? hex.toUpperCase() : hex}`
        })
        .join('')
    })
    .join('')
}

/** ファイルの中に、その文字列がそのままか、\uXXXX に逃がした形であるか */
export function containsText(content: string, text: string): boolean {
  return (
    content.includes(text) ||
    content.includes(escapeNonAscii(text, false)) ||
    content.includes(escapeNonAscii(text, true))
  )
}

/** index.html が読むエントリーのチャンク（<script type="module" src="...">）のパス（先頭の / を外す） */
export function entryChunkPaths(indexHtml: string): string[] {
  const paths: string[] = []
  for (const match of indexHtml.matchAll(/<script\b[^>]*\btype="module"[^>]*\bsrc="([^"]+)"/g)) {
    const src = match[1]
    if (src !== undefined) paths.push(src.replace(/^\.?\//, ''))
  }
  return paths
}

export type DistCheckInput = {
  readonly indexHtml: string
  /** dist の中の JavaScript（パスは dist からの相対、区切りは /） */
  readonly files: readonly DistFile[]
  /** fixtures の問題にしかない文字列 */
  readonly fixtureMarkers: readonly string[]
  readonly devMarkers: readonly string[]
  /** テストでしか使わないライブラリにしかない文字列 */
  readonly testOnlyMarkers?: readonly string[]
  /** 本番の問題の問題文（問題が0件なら null） */
  readonly questionSample: string | null
}

export type DistReport = {
  readonly errors: readonly string[]
  readonly notes: readonly string[]
}

export function checkDist(input: DistCheckInput): DistReport {
  const errors: string[] = []
  const notes: string[] = []
  const found = (marker: string) => input.files.filter((f) => containsText(f.content, marker))

  for (const marker of input.fixtureMarkers) {
    for (const file of found(marker))
      errors.push(`${file.path} に fixtures の問題（${marker}）が入っています`)
  }
  for (const marker of input.devMarkers) {
    for (const file of found(marker))
      errors.push(`${file.path} に開発用のコード（${marker}）が入っています`)
  }
  for (const marker of input.testOnlyMarkers ?? []) {
    for (const file of found(marker))
      errors.push(`${file.path} にテスト用のライブラリ（${marker}）が入っています`)
  }

  const entries = entryChunkPaths(input.indexHtml)
  if (entries.length === 0) errors.push('index.html にエントリーのチャンクが見つかりません')

  if (input.questionSample === null) {
    notes.push('本番の問題が0件なので、問題のチャンクの確かめを省きました')
  } else {
    const holders = found(input.questionSample).map((f) => f.path)
    const inEntry = holders.filter((p) => entries.includes(p))
    if (inEntry.length > 0) {
      errors.push(
        `問題がエントリーのチャンク（${inEntry.join('、')}）に入っています（別のチャンクに分ける）`,
      )
    } else if (holders.length === 0) {
      errors.push('本番の問題が、どのチャンクにも見つかりません')
    } else {
      notes.push(`問題は別のチャンク（${holders.join('、')}）にあります`)
    }
  }
  return { errors, notes }
}
