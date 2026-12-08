// 冒険マップ（design.md 6.1・4.11・4.14・4.15）：エリア一覧、記録、つづきから、せってい。保存の知らせ（M4 の 2.6・D5）。

import { unlockedAreaIds } from '../../game/progression.ts'
import { playerStatus } from '../../game/save.ts'
import { say } from '../../text/entry.ts'
import { COMMON, MAP, STORAGE } from '../../text/screens.ts'
import { Button } from '../components/Button.tsx'
import { Ruby } from '../components/Ruby.tsx'
import { StorageNotice } from '../components/StorageNotice.tsx'
import { enterArea, type PlayProps } from './shared.ts'

export function MapScreen({ state, save, ctx, dispatch, guard, fixedSeed }: PlayProps) {
  const mode = save.profile.display
  const areas = [...ctx.content.areas].sort((a, b) => a.order - b.order)
  const unlocked = unlockedAreaIds(ctx.content.areas, save.progress.clearedAreaIds)
  const run = save.run
  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-[480px] flex-col gap-4 p-4">
      <header className="flex items-center justify-between">
        <h1 className="text-ui text-2xl font-bold">
          <Ruby text={say(MAP.heading)} mode={mode} />
        </h1>
        <Button
          variant="secondary"
          className="text-base"
          onClick={guard(() => dispatch({ type: 'settings', open: true, now: Date.now() }))}
        >
          <Ruby text={say(COMMON.settings)} mode={mode} />
        </Button>
      </header>
      <p className="flex items-baseline gap-3 text-lg font-bold">
        <span>{save.profile.name}</span>
        <Ruby
          text={say(COMMON.level, { level: playerStatus(save, ctx.balance).level })}
          mode={mode}
        />
      </p>
      <StorageNotice state={state} mode={mode} />
      {state.notice === 'runDropped' ? (
        // 読み込みの修復で run を捨てたとき、1回だけ（M4 の D5）
        <p role="status" className="panel text-ui ruby-lines rounded-2xl px-3 py-2">
          <Ruby text={say(STORAGE.runDropped)} mode={mode} />
        </p>
      ) : null}
      {areas.map((area) => {
        const open = unlocked.includes(area.id)
        const record = save.records[area.id]
        const inThisArea = run !== null && run.areaId === area.id
        return (
          <section key={area.id} className="panel flex flex-col gap-3 rounded-3xl p-4">
            <h2 className="text-ui flex items-center gap-2 text-xl font-bold">
              <span aria-hidden="true" className="text-3xl">
                🌳
              </span>
              <Ruby text={area.name} mode={mode} />
            </h2>
            {record !== undefined ? (
              <ul className="text-ui grid grid-cols-2 gap-1 text-sm">
                <li>
                  <Ruby text={say(MAP.clears, { n: record.clears })} mode={mode} />
                </li>
                <li>
                  <Ruby text={say(MAP.bestCombo, { n: record.bestCombo })} mode={mode} />
                </li>
                {record.fewestQuestions !== null ? (
                  <li>
                    <Ruby text={say(MAP.fewest, { n: record.fewestQuestions })} mode={mode} />
                  </li>
                ) : null}
                {record.noDamageClear ? (
                  <li>
                    <Ruby text={say(MAP.noDamage)} mode={mode} />
                  </li>
                ) : null}
              </ul>
            ) : null}
            {inThisArea ? (
              <Button
                onClick={guard(() =>
                  dispatch({ type: 'navigate', route: 'play', now: Date.now() }),
                )}
              >
                <Ruby text={say(MAP.continue)} mode={mode} />
              </Button>
            ) : (
              <Button
                disabled={!open || run !== null}
                onClick={guard(() => enterArea(dispatch, save, area.id, fixedSeed))}
              >
                <Ruby text={say(MAP.enter)} mode={mode} />
              </Button>
            )}
          </section>
        )
      })}
      <section className="flex flex-col gap-1 rounded-3xl border-2 border-dashed border-[var(--wood)] bg-white/40 p-4 text-stone-600">
        <h2 className="text-ui font-bold">
          <Ruby text={say(MAP.nextArea)} mode={mode} />
        </h2>
        <p className="text-ui">
          <Ruby text={say(MAP.comingSoon)} mode={mode} />
        </p>
      </section>
      <Button
        variant="quiet"
        onClick={guard(() => dispatch({ type: 'navigate', route: 'title', now: Date.now() }))}
      >
        <Ruby text={say(MAP.changePlayer)} mode={mode} />
      </Button>
    </main>
  )
}
