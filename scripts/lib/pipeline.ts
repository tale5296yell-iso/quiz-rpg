// 問題の制作パイプライン（design.md 9.1）の中心部分。ファイルを読み書きしない純粋関数。
// - planExport：下書き → 確認用 TSV
// - planApprove：確認済み TSV → 正式な ID を付けた問題と、取り込み台帳
// ファイルの読み書きは scripts/export-review.ts・scripts/approve.ts が行う。

import { checkQuestion, normalizeForCompare, plainLength } from '../../src/data/checkQuestion.ts'
import { listReadings, toPlainText } from '../../src/data/furigana.ts'
import {
  countCoverage,
  parseContent,
  questionIdPattern,
  type RawContent,
} from '../../src/data/parseContent.ts'
import {
  type Content,
  DraftFileSchema,
  type DraftQuestion,
  type Ledger,
  LedgerSchema,
  type Question,
  type QuestionBody,
} from '../../src/data/schema.ts'
import type { Balance } from '../../src/game/balance.ts'
import {
  GENRE_IDS,
  HANDMADE_GENRE_IDS,
  type HandmadeGenreId,
  QUESTION_FLAGS,
  type QuestionFlag,
  STARS,
  type Stars,
} from '../../src/game/types.ts'
import { PATHS, questionFilePath } from './paths.ts'
import {
  decodeTsvBytes,
  encodeTsv,
  makeRecord,
  parseTsv,
  sanitizeTsvValue,
  type TsvColumn,
  type TsvRecord,
  toRecords,
} from './review-tsv.ts'

export type Failure = { readonly ok: false; readonly errors: readonly string[] }

// ── 共通 ──────────────────────────────────────────────

type DraftEntry = { readonly draft: DraftQuestion; readonly file: string }

type BrokenDraftFile = { readonly file: string; readonly messages: readonly string[] }

/**
 * 下書きのファイルを検証して、draftId から引けるようにする。
 * - ファイルをまたいだ draftId の重複は errors
 * - スキーマに合わないファイルは broken（呼び出し側が、対象のジャンルにかかわるときだけエラーにする。
 *   ほかのジャンルの作りかけの下書きで、作業全体を止めないため）
 */
export function collectDrafts(files: Readonly<Record<string, unknown>>): {
  drafts: Map<string, DraftEntry>
  errors: string[]
  broken: BrokenDraftFile[]
} {
  const drafts = new Map<string, DraftEntry>()
  const errors: string[] = []
  const broken: BrokenDraftFile[] = []
  for (const file of Object.keys(files).sort()) {
    const parsed = DraftFileSchema.safeParse(files[file])
    if (!parsed.success) {
      broken.push({
        file,
        messages: parsed.error.issues.map(
          (issue) => `drafts/${file} ${issue.path.join('.')}: ${issue.message}`,
        ),
      })
      continue
    }
    for (const draft of parsed.data) {
      const earlier = drafts.get(draft.draftId)
      if (earlier !== undefined) {
        errors.push(
          `draftId ${draft.draftId} が drafts/${earlier.file} と drafts/${file} の両方にあります`,
        )
      } else {
        drafts.set(draft.draftId, { draft, file })
      }
    }
  }
  return { drafts, errors, broken }
}

/** 下書きのファイル名が、そのジャンルのものか（<ジャンル>-<内容>.json） */
function isDraftFileOf(file: string, genre: string): boolean {
  return file.startsWith(`${genre}-`) || file === `${genre}.json`
}

function parseLedger(value: unknown): { ok: true; ledger: Ledger } | Failure {
  const parsed = LedgerSchema.safeParse(value)
  if (parsed.success) return { ok: true, ledger: parsed.data }
  return {
    ok: false,
    errors: parsed.error.issues.map(
      (issue) => `approved.json ${issue.path.join('.')}: ${issue.message}`,
    ),
  }
}

function parseExisting(
  raw: RawContent,
  balance: Balance,
): { ok: true; content: Content } | Failure {
  const result = parseContent(raw, { balance })
  if (result.content !== null) return { ok: true, content: result.content }
  return {
    ok: false,
    errors: [
      'src/data にエラーがあります。先に pnpm validate:content で直してください',
      ...result.issues
        .filter((issue) => issue.level === 'error')
        .map((issue) => `  ${issue.where}: ${issue.message}`),
    ],
  }
}

function isHandmadeGenre(value: string): value is HandmadeGenreId {
  const handmade: readonly string[] = HANDMADE_GENRE_IDS
  return handmade.includes(value)
}

/** flags を決まった順（QUESTION_FLAGS の順）にそろえる */
export function canonicalFlags(flags: readonly QuestionFlag[] | undefined): QuestionFlag[] {
  return QUESTION_FLAGS.filter((flag) => flags?.includes(flag))
}

function bodyOfDraft(draft: DraftQuestion): QuestionBody {
  const flags = canonicalFlags(draft.flags)
  return {
    genre: draft.genre,
    stars: draft.stars,
    text: draft.text,
    correct: draft.correct,
    wrong: draft.wrong,
    explanation: draft.explanation,
    ...(flags.length > 0 ? { flags } : {}),
  }
}

/** 取り込む列（本体）の値。TSV の列名ごと */
function bodyColumns(body: QuestionBody): Readonly<Record<BodyColumn, string>> {
  return {
    stars: String(body.stars),
    text: body.text,
    correct: body.correct,
    wrong1: body.wrong[0],
    wrong2: body.wrong[1],
    wrong3: body.wrong[2],
    explanation: body.explanation,
    flags: canonicalFlags(body.flags).join(','),
  }
}
const BODY_COLUMNS = [
  'stars',
  'text',
  'correct',
  'wrong1',
  'wrong2',
  'wrong3',
  'explanation',
  'flags',
] as const satisfies readonly TsvColumn[]
type BodyColumn = (typeof BODY_COLUMNS)[number]

const PLAIN_COLUMNS = [
  'textPlain',
  'choicesPlain',
  'explanationPlain',
  'yomi',
] as const satisfies readonly TsvColumn[]
type PlainColumn = (typeof PLAIN_COLUMNS)[number]

/** 確認で見る列（読みやすい列）。不正な記法なら例外 */
function plainColumns(body: QuestionBody): Readonly<Record<PlainColumn, string>> {
  const choices = [
    `〇 ${toPlainText(body.correct)}`,
    ...body.wrong.map((w) => `× ${toPlainText(w)}`),
  ].join(' ／ ')
  const readings: string[] = []
  for (const src of [body.text, body.correct, ...body.wrong, body.explanation]) {
    for (const { base, ruby } of listReadings(src)) {
      const pair = `${base}=${ruby}`
      if (!readings.includes(pair)) readings.push(pair)
    }
  }
  return {
    textPlain: toPlainText(body.text),
    choicesPlain: choices,
    explanationPlain: toPlainText(body.explanation),
    yomi: readings.join('、'),
  }
}

function tryPlainColumns(body: QuestionBody): Readonly<Record<PlainColumn, string>> | null {
  try {
    return plainColumns(body)
  } catch {
    return null
  }
}

function starCountsText(stars: readonly Stars[]): string {
  return STARS.map((s) => `★${s}: ${stars.filter((x) => x === s).length}`).join('、')
}

// ── export-review ─────────────────────────────────────

export type ExportInput = {
  readonly genre: string
  readonly draftFiles: Readonly<Record<string, unknown>>
  readonly ledger: unknown
  readonly raw: RawContent
  readonly balance: Balance
  /** YYYYMMDD */
  readonly date: string
  /** content/review にすでにあるファイル名（上書きしないため） */
  readonly existingNames: readonly string[]
}

export type ExportPlan = {
  readonly ok: true
  readonly fileName: string
  readonly tsv: string
  readonly count: number
  readonly report: readonly string[]
}

export function planExport(input: ExportInput): ExportPlan | Failure {
  const { genre, balance } = input
  const errors: string[] = []
  if (!isHandmadeGenre(genre)) {
    return {
      ok: false,
      errors: [`手作業のジャンルを指定してください: ${HANDMADE_GENRE_IDS.join(', ')}`],
    }
  }
  if (!/^\d{8}$/u.test(input.date)) {
    return { ok: false, errors: [`日付は YYYYMMDD の形にします: ${input.date}`] }
  }
  const ledger = parseLedger(input.ledger)
  if (!ledger.ok) return ledger
  const existing = parseExisting(input.raw, balance)
  if (!existing.ok) return existing
  const { drafts, errors: draftErrors, broken } = collectDrafts(input.draftFiles)
  // 壊れたファイルは、このジャンルのもの、またはジャンルの分からない名前のものならエラー。
  // はっきりほかのジャンルのもの（<ほかのジャンル>-…）だけを、知らせて飛ばす
  const isOtherGenreFile = (file: string) =>
    !isDraftFileOf(file, genre) && HANDMADE_GENRE_IDS.some((g) => isDraftFileOf(file, g))
  const brokenElsewhere = broken.filter((b) => isOtherGenreFile(b.file))
  const brokenBlocking = broken.filter((b) => !isOtherGenreFile(b.file))
  const blocking = [
    ...draftErrors,
    ...brokenBlocking.flatMap((b) => b.messages),
    ...(brokenBlocking.some((b) => !isDraftFileOf(b.file, genre))
      ? [
          '下書きのファイル名は「<ジャンル>-<内容>.json」にします（ジャンルの分からないファイルが壊れていると、止めます）',
        ]
      : []),
  ]
  if (blocking.length > 0) return { ok: false, errors: blocking }

  const ofGenre = [...drafts.values()]
    .map((entry) => entry.draft)
    .filter((draft) => draft.genre === genre)
  const targets = ofGenre.filter((draft) => ledger.ledger[draft.draftId] === undefined)
  const skipped = ofGenre.filter((draft) => ledger.ledger[draft.draftId] !== undefined)
  const skippedNg = skipped.filter((draft) => ledger.ledger[draft.draftId]?.status === 'NG')
  const skippedLine =
    skipped.length > 0
      ? [
          `台帳にあるため飛ばした下書き: ${skipped.length} 問（うち NG ${skippedNg.length} 問）。直した下書きは、新しい draftId で出してください`,
        ]
      : []
  const brokenLines = brokenElsewhere.map(
    (b) => `ほかのジャンルの下書き drafts/${b.file} がスキーマに合いません（今回は飛ばします）`,
  )
  if (targets.length === 0) {
    return {
      ok: false,
      errors: [`${genre} の、まだ取り込んでいない下書きがありません`, ...skippedLine],
    }
  }

  // 検査（エラーがあれば何も書かない）
  const autoWarnings = new Map<string, string[]>()
  const existingTexts = new Map<string, string>()
  for (const q of existing.content.questions) {
    const key = q.genre === genre ? normalizeForCompare(q.text) : null
    if (key !== null) existingTexts.set(key, q.id)
  }
  const draftTexts = new Map<string, string>()
  for (const draft of targets) {
    const warnings: string[] = []
    for (const issue of checkQuestion(bodyOfDraft(draft), balance)) {
      const label = issue.field === '-' ? '' : `${issue.field}: `
      if (issue.level === 'error') {
        errors.push(`${draft.draftId} ${label}${issue.message}`)
      } else {
        warnings.push(`${label}${issue.message}`)
      }
    }
    autoWarnings.set(draft.draftId, warnings)
    const key = normalizeForCompare(draft.text)
    if (key === null) continue
    const sameExisting = existingTexts.get(key)
    if (sameExisting !== undefined) {
      errors.push(`${draft.draftId} 問題文が、取り込み済みの ${sameExisting} と同じです`)
    }
    const sameDraft = draftTexts.get(key)
    if (sameDraft !== undefined) {
      errors.push(`${draft.draftId} 問題文が、下書き ${sameDraft} と同じです`)
    }
    draftTexts.set(key, draft.draftId)
  }
  if (errors.length > 0) return { ok: false, errors }

  // ★の順に並べる（★の中は下書きの順）
  const sorted = [...targets].sort((a, b) => a.stars - b.stars)
  const records: TsvRecord[] = sorted.map((draft) => {
    const body = bodyOfDraft(draft)
    const plain = plainColumns(body)
    const columns = bodyColumns(body)
    const warn = [
      ...(draft.warn !== undefined && draft.warn !== '' ? [sanitizeTsvValue(draft.warn)] : []),
      ...(autoWarnings.get(draft.draftId) ?? []).map((w) => `[自動] ${sanitizeTsvValue(w)}`),
    ].join(' ／ ')
    return makeRecord((column) => {
      if (column === 'draftId') return draft.draftId
      if (column === 'status' || column === 'note') return ''
      if (column === 'warn') return warn
      if (isPlainColumn(column)) return plain[column]
      if (isBodyColumn(column)) return columns[column]
      return ''
    })
  })

  let fileName = `${genre}-${input.date}.tsv`
  for (let n = 2; input.existingNames.includes(fileName); n++) {
    fileName = `${genre}-${input.date}-${n}.tsv`
  }

  const longestIds = sorted
    .filter((draft) => {
      const correct = plainLength(draft.correct) ?? 0
      return draft.wrong.every((w) => correct > (plainLength(w) ?? 0))
    })
    .map((draft) => draft.draftId)
  const longest = longestIds.length
  const warningCount = [...autoWarnings.values()].reduce((sum, list) => sum + list.length, 0)
  // どの下書きを直せばよいか分かるように、draftId ごとに出す（M5 の D7）
  const warningLines = sorted.flatMap((draft) =>
    (autoWarnings.get(draft.draftId) ?? []).map((w) => `  ${draft.draftId} ${w}`),
  )
  const report = [
    `${sorted.length} 問（${starCountsText(sorted.map((d) => d.stars))}）`,
    `正解がいちばん長い問題: ${longest}/${sorted.length}（${Math.round((longest / sorted.length) * 100)}%。4択なら 25% 前後。30%以下にする。多いと、長さで当てられます）`,
    ...(longest > 0 ? [`  ${longestIds.join('、')}`] : []),
    `自動の注記: ${warningCount} 件（warn 列に [自動] として書きます）`,
    ...warningLines,
    ...skippedLine,
    ...brokenLines,
  ]
  return { ok: true, fileName, tsv: encodeTsv(records), count: sorted.length, report }
}

function isPlainColumn(column: TsvColumn): column is PlainColumn {
  const columns: readonly string[] = PLAIN_COLUMNS
  return columns.includes(column)
}

function isBodyColumn(column: TsvColumn): column is BodyColumn {
  const columns: readonly string[] = BODY_COLUMNS
  return columns.includes(column)
}

// ── approve ───────────────────────────────────────────

export type ApproveInput = {
  readonly tsvBytes: Uint8Array
  /** TSV のファイル名（台帳に残す） */
  readonly tsvName: string
  readonly draftFiles: Readonly<Record<string, unknown>>
  readonly ledger: unknown
  readonly raw: RawContent
  readonly balance: Balance
}

export type FileWrite = { readonly path: string; readonly text: string }

export type ApprovePlan = {
  readonly ok: true
  /** 書き込むファイル（root からの相対パス）。問題 → 台帳の順 */
  readonly writes: readonly FileWrite[]
  readonly report: readonly string[]
}

type Import = {
  readonly draftId: string
  readonly line: number
  readonly status: 'OK' | 'FIX'
  readonly body: QuestionBody
  readonly note: string
}

/** status の表記ゆれ（前後の空白、全角、小文字）をそろえる */
function normalizeStatus(value: string): string {
  return value.normalize('NFKC').trim().toUpperCase()
}

/** note の改行やタブを空白にする（表計算ソフトのセルの中の改行） */
function normalizeNote(value: string): string {
  return value.replace(/\s+/gu, ' ').trim()
}

/** 表計算ソフトが値を変えたように見えるか（日付・式・数字だけ） */
function looksConverted(before: string, after: string): string | null {
  if (/^\d{1,4}[/-]\d{1,2}(?:[/-]\d{1,4})?$/u.test(after)) return '日付に変えられたおそれ'
  if (/^[=+\-@]/u.test(after) && !/^[=+\-@]/u.test(before)) return '式として扱われたおそれ'
  if (/^\d+(?:\.\d+)?$/u.test(after) && !/^\d+(?:\.\d+)?$/u.test(before)) {
    return '数値に変えられたおそれ'
  }
  return null
}

function parseTsvBody(
  record: TsvRecord,
  genre: HandmadeGenreId,
): { ok: true; body: QuestionBody } | { ok: false; error: string } {
  const starsText = record.stars.trim()
  const stars = STARS.find((s) => String(s) === starsText)
  if (stars === undefined)
    return { ok: false, error: `stars が 1〜5 ではありません: ${record.stars}` }
  const flagNames = record.flags
    .split(',')
    .map((flag) => flag.trim())
    .filter((flag) => flag !== '')
  const flags: QuestionFlag[] = []
  for (const name of flagNames) {
    const flag = QUESTION_FLAGS.find((f) => f === name)
    if (flag === undefined) return { ok: false, error: `知らない flags です: ${name}` }
    flags.push(flag)
  }
  const canonical = canonicalFlags(flags)
  return {
    ok: true,
    body: {
      genre,
      stars,
      text: record.text,
      correct: record.correct,
      wrong: [record.wrong1, record.wrong2, record.wrong3],
      explanation: record.explanation,
      ...(canonical.length > 0 ? { flags: canonical } : {}),
    },
  }
}

function serializeQuestions(questions: readonly Question[]): string {
  const ordered = questions.map((q) => {
    const flags = canonicalFlags(q.flags)
    return {
      id: q.id,
      genre: q.genre,
      stars: q.stars,
      text: q.text,
      correct: q.correct,
      wrong: q.wrong,
      explanation: q.explanation,
      ...(flags.length > 0 ? { flags } : {}),
    }
  })
  return `${JSON.stringify(ordered, null, 2)}\n`
}

export function planApprove(input: ApproveInput): ApprovePlan | Failure {
  const { balance } = input
  const decoded = decodeTsvBytes(input.tsvBytes)
  if (!decoded.ok) return { ok: false, errors: [decoded.error] }
  const rows = parseTsv(decoded.text)
  if (!rows.ok) return { ok: false, errors: [rows.error] }
  const table = toRecords(rows.rows)
  if (!table.ok) return { ok: false, errors: [table.error] }
  const ledgerParsed = parseLedger(input.ledger)
  if (!ledgerParsed.ok) return ledgerParsed
  const ledger = ledgerParsed.ledger
  const existing = parseExisting(input.raw, balance)
  if (!existing.ok) return existing
  const content = existing.content
  const { drafts, errors: draftErrors, broken: brokenDrafts } = collectDrafts(input.draftFiles)
  if (draftErrors.length > 0) return { ok: false, errors: draftErrors }

  // 起動時の整合性：台帳の ID は、問題か retired-ids にあり、台帳の中で重複しない
  const knownIds = new Set([...content.questions.map((q) => q.id), ...content.retiredIds])
  const ledgerIds = Object.entries(ledger).flatMap(([draftId, entry]) =>
    entry.id === null ? [] : [{ draftId, id: entry.id }],
  )
  const missing = ledgerIds.filter(({ id }) => !knownIds.has(id))
  const duplicated = ledgerIds.filter(
    ({ id }, index) => ledgerIds.findIndex((other) => other.id === id) !== index,
  )
  if (missing.length > 0 || duplicated.length > 0) {
    return {
      ok: false,
      errors: [
        '取り込み台帳（content/approved.json）と問題のファイルが食い違っています。前回の取り込みが途中で止まったおそれがあります。git の差分を確かめてください',
        ...missing.map(({ draftId, id }) => `  ${draftId} → ${id} が src/data にありません`),
        ...duplicated.map(({ draftId, id }) => `  ${draftId} → ${id} が台帳の中で重複しています`),
      ],
    }
  }
  const brokenHint =
    brokenDrafts.length > 0
      ? `（スキーマに合わない下書きのファイルがあります: ${brokenDrafts.map((b) => b.file).join(', ')}）`
      : ''

  const errors: string[] = []
  const report: string[] = []
  const warnings: string[] = []
  const imports: Import[] = []
  const ngs: { draftId: string; note: string }[] = []
  const already: string[] = []
  const ngAgain: string[] = []
  const seen = new Set<string>()
  const genresInTsv = new Set<HandmadeGenreId>()
  let unreviewed = 0

  for (const { line, record } of table.records) {
    const at = `${line}行目`
    const draftId = record.draftId.trim()
    if (draftId === '') {
      errors.push(`${at}: draftId が空です`)
      continue
    }
    if (seen.has(draftId)) {
      errors.push(`${at} ${draftId}: TSV の中で draftId が重複しています`)
      continue
    }
    seen.add(draftId)
    const status = normalizeStatus(record.status)
    if (status !== '' && status !== 'OK' && status !== 'FIX' && status !== 'NG') {
      errors.push(
        `${at} ${draftId}: status は 空欄・OK・NG・FIX のどれかにします（${record.status}）`,
      )
      continue
    }
    const entry = drafts.get(draftId)
    if (entry === undefined) {
      errors.push(
        `${at} ${draftId}: この draftId の下書きが content/drafts にありません${brokenHint}`,
      )
      continue
    }
    const genre = entry.draft.genre
    if (!isHandmadeGenre(genre)) {
      errors.push(`${at} ${draftId}: ${genre} は手作業のジャンルではありません`)
      continue
    }
    genresInTsv.add(genre)
    if (status === '') {
      unreviewed += 1
      continue
    }
    const recorded = ledger[draftId]
    if (recorded !== undefined) {
      if (recorded.status === 'NG' && status !== 'NG') {
        // NG にした下書きを、同じ draftId のまま直して出し直した場合（取り込まれない）
        ngAgain.push(draftId)
      } else {
        already.push(draftId)
      }
      continue
    }
    const note = normalizeNote(record.note)
    if (status === 'NG') {
      ngs.push({ draftId, note })
      continue
    }

    const parsed = parseTsvBody(record, genre)
    if (!parsed.ok) {
      errors.push(`${at} ${draftId}: ${parsed.error}`)
      continue
    }
    const draftBody = bodyOfDraft(entry.draft)
    const before = bodyColumns(draftBody)
    const after = bodyColumns(parsed.body)
    const changed = BODY_COLUMNS.filter((column) => before[column] !== after[column])

    // 読みやすい列だけを直していないか（直しても取り込まれないため）
    const fromDraft = tryPlainColumns(draftBody)
    if (fromDraft === null) {
      errors.push(
        `${at} ${draftId}: 下書き（drafts/${entry.file}）のふりがな記法が正しくありません。pnpm export-review ${genre} --dry-run で確かめてください`,
      )
      continue
    }
    const fromTsv = tryPlainColumns(parsed.body)
    const editedPlain = PLAIN_COLUMNS.filter(
      (column) => record[column] !== fromDraft[column] && record[column] !== fromTsv?.[column],
    )
    if (editedPlain.length > 0) {
      errors.push(
        `${at} ${draftId}: ${editedPlain.join('・')} が変わっています。読みやすい列は、直しても取り込まれません。右側の text などの列を直して、status を FIX にしてください`,
      )
      continue
    }

    if (status === 'OK') {
      if (changed.length === 1 && changed[0] === 'stars') {
        errors.push(
          `${at} ${draftId}: ★が下書きと違います。★を変えたときは status を FIX にしてください`,
        )
        continue
      }
      if (changed.length > 0) {
        errors.push(
          `${at} ${draftId}: OK なのに、下書きと違う列があります（${changed.join('・')}）。表計算ソフトが値を変えたか、FIX の付け忘れです`,
        )
        continue
      }
    } else {
      if (changed.length === 0) {
        errors.push(
          `${at} ${draftId}: FIX ですが、取り込む列（text など）が下書きから変わっていません`,
        )
        continue
      }
      report.push(`FIX ${draftId}（${at}）`)
      for (const column of changed) {
        report.push(`  ${column}: ${before[column]} → ${after[column]}`)
        const suspicious = looksConverted(before[column], after[column])
        if (suspicious !== null) {
          warnings.push(
            `⚠ ${draftId} ${column}: ${suspicious}があります（${after[column]}）。値を確かめてください`,
          )
        }
      }
    }
    imports.push({ draftId, line, status, body: parsed.body, note })
  }

  // 取り込む問題の検査（1問ごと、問題文の重複）
  const textOwner = new Map<string, string>()
  for (const q of content.questions) {
    const key = normalizeForCompare(q.text)
    if (key !== null) textOwner.set(`${q.genre}:${key}`, q.id)
  }
  for (const item of imports) {
    for (const issue of checkQuestion(item.body, balance)) {
      const label = issue.field === '-' ? '' : ` ${issue.field}`
      const message = `${item.line}行目 ${item.draftId}${label}: ${issue.message}`
      if (issue.level === 'error') errors.push(message)
      else warnings.push(message)
    }
    const key = normalizeForCompare(item.body.text)
    if (key === null) continue
    const owner = textOwner.get(`${item.body.genre}:${key}`)
    if (owner !== undefined) {
      errors.push(
        `${item.line}行目 ${item.draftId}: 問題文が ${owner} と同じです（二重に取り込もうとしていないか、確かめてください）`,
      )
    } else {
      textOwner.set(`${item.body.genre}:${key}`, item.draftId)
    }
  }
  if (errors.length > 0) return { ok: false, errors }

  // ID の採番：ジャンルごとに、既存と retired の最大番号 + 1 から
  const nextNumber = new Map<HandmadeGenreId, number>()
  const numberOf = (id: string, genre: string): number => {
    const match = questionIdPattern(genre).exec(id)
    return match?.[1] === undefined ? 0 : Number(match[1])
  }
  for (const genre of HANDMADE_GENRE_IDS) {
    const used = [...content.questions.map((q) => q.id), ...content.retiredIds].map((id) =>
      numberOf(id, genre),
    )
    nextNumber.set(genre, Math.max(0, ...used) + 1)
  }
  const added: Question[] = []
  const idLines: string[] = []
  const newLedger: Ledger = { ...ledger }
  for (const item of imports) {
    const genre = item.body.genre
    if (!isHandmadeGenre(genre)) continue
    const n = nextNumber.get(genre) ?? 1
    nextNumber.set(genre, n + 1)
    const id = `${genre}-${String(n).padStart(4, '0')}`
    added.push({ id, ...item.body })
    idLines.push(`  ${id} ← ${item.draftId}`)
    newLedger[item.draftId] = { status: item.status, id, tsv: input.tsvName, note: item.note }
  }
  for (const ng of ngs) {
    newLedger[ng.draftId] = { status: 'NG', id: null, tsv: input.tsvName, note: ng.note }
  }

  // 書き込む内容を作り、取り込んだ後のコンテンツ全体をもう一度検証する
  const allQuestions = [...content.questions, ...added]
  const touched = GENRE_IDS.filter((genre) => added.some((q) => q.genre === genre)).map(
    (genre) => ({
      genre,
      text: serializeQuestions(allQuestions.filter((q) => q.genre === genre)),
    }),
  )
  const writes: FileWrite[] = touched.map(({ genre, text }) => ({
    path: questionFilePath(genre),
    text,
  }))
  if (touched.length > 0) {
    const questionFiles: Record<string, unknown> = { ...input.raw.questionFiles }
    for (const { genre, text } of touched) questionFiles[genre] = JSON.parse(text)
    const after = parseContent({ ...input.raw, questionFiles }, { balance })
    if (after.content === null) {
      return {
        ok: false,
        errors: after.issues
          .filter((issue) => issue.level === 'error')
          .map((issue) => `取り込み後の検証: ${issue.where}: ${issue.message}`),
      }
    }
  }
  if (added.length > 0 || ngs.length > 0) {
    writes.push({ path: PATHS.ledger, text: `${JSON.stringify(newLedger, null, 2)}\n` })
  }

  // 報告
  const summary = [
    `取り込む: ${added.length} 問（OK ${imports.filter((i) => i.status === 'OK').length}、FIX ${imports.filter((i) => i.status === 'FIX').length}）`,
    `NG: ${ngs.length} 問`,
    `未確認（status が空欄）: ${unreviewed} 問`,
    ...(already.length > 0 ? [`取り込み済みのため飛ばした: ${already.length} 問`] : []),
    ...(ngAgain.length > 0
      ? [
          `NG として記録済みのため飛ばした: ${ngAgain.length} 問（${ngAgain.join(', ')}）。直したものは、新しい draftId の下書きで出し直してください`,
        ]
      : []),
  ]
  const coverage = countCoverage(allQuestions)
  const shortage = [...genresInTsv].flatMap((genre) => {
    const counts = coverage.find((c) => c.genre === genre)?.counts
    if (counts === undefined) return []
    const lacks = STARS.flatMap((s, i) => {
      const lack = (balance.contentTargets.starCounts[i] ?? 0) - (counts[i] ?? 0)
      return lack > 0 ? [`★${s} あと${lack}`] : []
    })
    return [`${genre} の枠の不足: ${lacks.length > 0 ? lacks.join('、') : 'なし'}`]
  })
  const ngLines = ngs.map(
    (ng) => `  NG ${ng.draftId}: ${ng.note === '' ? '（メモなし）' : ng.note}`,
  )
  return {
    ok: true,
    writes,
    report: [
      ...summary,
      ...(idLines.length > 0 ? ['付けた ID:', ...idLines] : []),
      ...report,
      ...warnings.map((w) => `警告: ${w}`),
      ...shortage,
      ...(ngLines.length > 0 ? ['NG の一覧（直した下書きを作るときに使う）:', ...ngLines] : []),
    ],
  }
}
