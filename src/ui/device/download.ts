// ファイルの書き出し（ダウンロード）と、ファイル名の日付・保存した日時の表示（M4 の 2.7）。ブラウザに依存するので src/ui/device に置く。

import type { ExportFile } from '../../db/exportImport.ts'

/**
 * Blob の URL を消すまでの時間。iOS Safari は「ダウンロードしますか？」の確かめに答えてから URL を読むので、
 * すぐに消すと書き出せない（数KB なので、しばらく残しても害はない）
 */
const REVOKE_DELAY_MS = 40_000

const pad = (n: number) => String(n).padStart(2, '0')

/** ファイル名に入れる日付（その端末の時間帯で YYYYMMDD） */
export function dateLabel(now: Date): string {
  return `${now.getFullYear()}${pad(now.getMonth() + 1)}${pad(now.getDate())}`
}

/** 文字列をファイルとして保存させる（Blob と <a download>） */
export function downloadText(file: ExportFile): void {
  const blob = new Blob([file.text], { type: 'application/json' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = file.fileName
  document.body.append(a)
  a.click()
  a.remove()
  window.setTimeout(() => URL.revokeObjectURL(url), REVOKE_DELAY_MS)
}

/** 保存した日時（その端末の時間帯で YYYY/MM/DD HH:MM。上書きの確かめで、古いバックアップと見分けるため年も出す） */
export function formatSavedAt(at: number): string {
  const d = new Date(at)
  return `${d.getFullYear()}/${pad(d.getMonth() + 1)}/${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`
}
