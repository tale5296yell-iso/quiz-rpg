// クリアの後（design.md 4.15・6.1、M3 の 2.4）：つづきは じゅんびちゅう、［もういちど <エリア>へ］［ちずへ］。

import { say } from '../../text/entry.ts'
import { AFTER_CLEAR } from '../../text/screens.ts'
import { Button } from '../components/Button.tsx'
import { Ruby } from '../components/Ruby.tsx'
import { enterArea, type PlayProps } from './shared.ts'

export function AfterClearScreen({ save, ctx, dispatch, guard, fixedSeed }: PlayProps) {
  const mode = save.profile.display
  // いちばん最近クリアしたエリア（M3 のコンテンツでは森だけ）
  const areaId = save.progress.clearedAreaIds.at(-1)
  const area = areaId === undefined ? undefined : ctx.index.areaById.get(areaId)
  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-[480px] flex-col justify-center gap-4 p-6">
      <h1 className="text-ui ruby-lines text-center text-2xl font-bold">
        <Ruby text={say(AFTER_CLEAR.heading)} mode={mode} />
      </h1>
      <p className="text-ui ruby-lines text-center text-lg">
        <Ruby text={say(AFTER_CLEAR.body)} mode={mode} />
      </p>
      <p className="text-ui ruby-lines text-center text-base font-bold text-emerald-800">
        <Ruby text={say(AFTER_CLEAR.replayHint)} mode={mode} />
      </p>
      {area !== undefined ? (
        <Button onClick={guard(() => enterArea(dispatch, save, area.id, fixedSeed))}>
          <Ruby text={say(AFTER_CLEAR.again, { area: area.name })} mode={mode} />
        </Button>
      ) : null}
      <Button
        variant="secondary"
        onClick={guard(() => dispatch({ type: 'navigate', route: 'map', now: Date.now() }))}
      >
        <Ruby text={say(AFTER_CLEAR.toMap)} mode={mode} />
      </Button>
    </main>
  )
}
