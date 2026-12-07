// 確認用 TSV の組み立てと読み取り（純粋関数。design.md 9.1）。
// 書き出し：BOM 付き UTF-8、改行は CRLF、値は引用符で囲まない（タブ・改行・" を含む値は受け付けない）。
// 読み取り：表計算ソフトが書き出す形に合わせる（BOM の有無、CRLF/LF/CR、引用符で囲んだ値・複数行の値）。

/** 確認用 TSV の列（左が確認で見る列、右が取り込む列） */
export const TSV_COLUMNS = [
  'draftId',
  'status',
  'note',
  'stars',
  'textPlain',
  'choicesPlain',
  'explanationPlain',
  'yomi',
  'warn',
  'text',
  'correct',
  'wrong1',
  'wrong2',
  'wrong3',
  'explanation',
  'flags',
] as const
export type TsvColumn = (typeof TSV_COLUMNS)[number]
export type TsvRecord = Readonly<Record<TsvColumn, string>>

const BOM = '﻿'

/** TSV の値として書けない文字（タブ・改行・"）を含むか */
export function hasUnsafeTsvChar(value: string): boolean {
  return /[\t\r\n"]/u.test(value)
}

/** 注記などの自由な文字列を、TSV に書ける形にする（タブ・改行は空白、" は ”） */
export function sanitizeTsvValue(value: string): string {
  return value.replace(/[\t\r\n]+/gu, ' ').replace(/"/gu, '”')
}

/** 行の配列を TSV の文字列にする。書けない文字を含む値があれば例外 */
export function encodeTsv(records: readonly TsvRecord[]): string {
  const lines = [TSV_COLUMNS.join('\t')]
  for (const record of records) {
    const cells = TSV_COLUMNS.map((column) => {
      const value = record[column]
      if (hasUnsafeTsvChar(value)) {
        throw new Error(`TSV に書けない文字（タブ・改行・"）があります: ${column}`)
      }
      return value
    })
    lines.push(cells.join('\t'))
  }
  return `${BOM}${lines.join('\r\n')}\r\n`
}

/** バイト列を UTF-8 として読む。BOM は外す。UTF-8 として読めなければエラー */
export function decodeTsvBytes(
  bytes: Uint8Array,
): { ok: true; text: string } | { ok: false; error: string } {
  try {
    const text = new TextDecoder('utf-8', { fatal: true, ignoreBOM: true }).decode(bytes)
    return { ok: true, text: text.startsWith(BOM) ? text.slice(1) : text }
  } catch {
    return {
      ok: false,
      error:
        'UTF-8 として読めません。Google スプレッドシートか LibreOffice で、UTF-8 の TSV として保存してください（Excel は使えません。content/review/README.md）',
    }
  }
}

/**
 * TSV の文字列を、行とセルに分ける（引用符を解釈する）。
 * - セルの先頭の " から次の単独の " までは引用（中のタブ・改行はそのまま、"" は " ）
 * - 改行は CRLF・LF・CR のどれでもよい
 * - すべてのセルが空の行は飛ばす
 * - 閉じていない引用符や、閉じた引用符のあとに文字が続くものはエラー
 *   （後ろの行が1つのセルに飲み込まれたり、値が黙って変わったりしないように）
 * 各行には、ファイルの中での行番号（1から）を付ける。
 */
export function parseTsv(
  text: string,
): { ok: true; rows: TsvRow[] } | { ok: false; error: string } {
  const rows: TsvRow[] = []
  let cells: string[] = []
  let cell = ''
  let atCellStart = true
  let inQuotes = false
  let line = 1
  let rowLine = 1

  const endCell = () => {
    cells.push(cell)
    cell = ''
    atCellStart = true
  }
  const endRow = () => {
    endCell()
    if (cells.some((c) => c !== '')) rows.push({ line: rowLine, cells })
    cells = []
  }

  let quoteStartLine = 0
  for (let i = 0; i < text.length; i++) {
    const ch = text.charAt(i)
    if (inQuotes) {
      if (ch === '"') {
        if (text.charAt(i + 1) === '"') {
          cell += '"'
          i += 1
        } else {
          inQuotes = false
          const next = text.charAt(i + 1)
          if (next !== '' && next !== '\t' && next !== '\r' && next !== '\n') {
            return {
              ok: false,
              error: `${line}行目: 引用符（"）を閉じたあとに文字が続いています。値の中の " を「」などに直してください`,
            }
          }
        }
      } else {
        if (ch === '\n' || (ch === '\r' && text.charAt(i + 1) !== '\n')) line += 1
        cell += ch
      }
      continue
    }
    if (ch === '"' && atCellStart) {
      inQuotes = true
      atCellStart = false
      quoteStartLine = line
      continue
    }
    if (ch === '\t') {
      endCell()
      continue
    }
    if (ch === '\r' || ch === '\n') {
      if (ch === '\r' && text.charAt(i + 1) === '\n') i += 1
      endRow()
      line += 1
      rowLine = line
      continue
    }
    cell += ch
    atCellStart = false
  }
  if (inQuotes) {
    return {
      ok: false,
      error: `${quoteStartLine}行目: 引用符（"）が閉じていません。値の先頭の " を消すか、「」などに直してください`,
    }
  }
  if (cell !== '' || cells.length > 0) endRow()
  return { ok: true, rows }
}

export type TsvRow = { readonly line: number; readonly cells: readonly string[] }

/**
 * 見出しの行から列を探し、各行を列名つきの値にする。値は NFC に正規化する。
 * 足りない列があればエラー。列の並びは問わない。
 */
export function toRecords(
  rows: readonly { line: number; cells: readonly string[] }[],
): { ok: true; records: { line: number; record: TsvRecord }[] } | { ok: false; error: string } {
  const [header, ...body] = rows
  if (header === undefined) return { ok: false, error: 'TSV が空です' }
  const names = header.cells.map((cell) => cell.trim())
  const missing = TSV_COLUMNS.filter((column) => !names.includes(column))
  if (missing.length > 0) {
    return { ok: false, error: `TSV に必要な列がありません: ${missing.join(', ')}` }
  }
  const index = (column: TsvColumn) => names.indexOf(column)
  const records = body.map(({ line, cells }) => ({
    line,
    record: makeRecord((column) => (cells[index(column)] ?? '').normalize('NFC')),
  }))
  return { ok: true, records }
}

/** 列ごとの値から TsvRecord を作る */
export function makeRecord(cellOf: (column: TsvColumn) => string): TsvRecord {
  return {
    draftId: cellOf('draftId'),
    status: cellOf('status'),
    note: cellOf('note'),
    stars: cellOf('stars'),
    textPlain: cellOf('textPlain'),
    choicesPlain: cellOf('choicesPlain'),
    explanationPlain: cellOf('explanationPlain'),
    yomi: cellOf('yomi'),
    warn: cellOf('warn'),
    text: cellOf('text'),
    correct: cellOf('correct'),
    wrong1: cellOf('wrong1'),
    wrong2: cellOf('wrong2'),
    wrong3: cellOf('wrong3'),
    explanation: cellOf('explanation'),
    flags: cellOf('flags'),
  }
}
