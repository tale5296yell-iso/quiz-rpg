import { STORY_LABEL, type StoryLetter, type StoryLine } from '../text/story.ts'
import { typeUnits } from '../ui/view/typewriter.ts'

export type LogEntry = {
  readonly speaker: string | null
  readonly text: string
}

const PERSON_NAME: Readonly<Record<string, string | undefined>> = {
  iso: STORY_LABEL.iso,
  mother: STORY_LABEL.mother,
  father: STORY_LABEL.father,
}

/** 会話の名札とログは同じ名前を使う。地の文には名前を出さない。 */
export function speakerName(line: StoryLine, monsterName?: string): string | null {
  const name = PERSON_NAME[line.who] ?? monsterName
  if (!name) return null
  return line.together ? `${STORY_LABEL.iso}と${name}` : name
}

/** 文字送り中は、出終わった単位まで。ルビを途中で切らない。 */
export function typedSoFar(text: string, elapsed: number): string {
  let visible = ''
  for (const unit of typeUnits(text)) {
    if (unit.at + unit.ms > elapsed) break
    visible += unit.ruby === null ? unit.text : `{${unit.text}|${unit.ruby}}`
  }
  return visible
}

export function readLetter(letter: StoryLetter): LogEntry {
  return { speaker: STORY_LABEL.lettersHeading, text: letter.lines.join('\n') }
}

/** 再開位置や飛ばした区間を台本から補わない。一覧で戻った先より後のせりふも除く。 */
export function logAt(
  history: ReadonlyMap<number, LogEntry>,
  index: number,
  current: LogEntry | null,
) {
  const entries = Array.from(history, ([at, entry]) => ({ ...entry, at }))
    .filter(({ at }) => at < index)
    .sort((a, b) => a.at - b.at)
  if (current?.text) entries.push({ ...current, at: index })
  return entries
}
