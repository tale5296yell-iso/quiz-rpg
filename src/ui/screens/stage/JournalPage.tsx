import type { DisplayMode } from '../../../game/types.ts'
import { say } from '../../../text/entry.ts'
import { STAGE } from '../../../text/screens.ts'
import { Ruby } from '../../components/Ruby.tsx'
import type { StageChip } from '../../view/stageView.ts'
import { MissionList } from './Missions.tsx'

/** 闇の森の出発前の手帳。目標は全て達成しても、そのまま読み返せる。 */
export function JournalPage({
  chip,
  mode,
}: {
  readonly chip: Pick<StageChip, 'missions' | 'record'>
  readonly mode: DisplayMode
}) {
  const { missions, record } = chip
  const tally = say(STAGE.journalGoals, {
    n: missions.filter((m) => m.done).length,
    total: missions.length,
  })
  return (
    <div className="journal-page">
      <h3 className="ruby-lines">
        <Ruby text={say(STAGE.goal)} mode={mode} />
        <small className="journal-tally">
          <Ruby text={tally} mode={mode} />
        </small>
      </h3>
      <MissionList missions={missions} mode={mode} />
      {record !== null ? (
        <p className="journal-best ruby-lines">
          <span>
            <Ruby text={say(STAGE.journalBest)} mode={mode} />
          </span>
          {record.fewestQuestions !== null ? (
            <span>
              <Ruby text={say(STAGE.journalFewest, { n: record.fewestQuestions })} mode={mode} />
            </span>
          ) : null}
          <span>
            <Ruby text={say(STAGE.journalCombo, { n: record.bestCombo })} mode={mode} />
          </span>
        </p>
      ) : null}
    </div>
  )
}
