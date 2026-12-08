// クリアの後（design.md 4.15・6.1、M3 の 2.4）：つづきは じゅんびちゅう、［もういちど <エリア>へ］［ちずへ］。

import { say } from '../../text/entry.ts'
import { AFTER_CLEAR } from '../../text/screens.ts'
import { CmdButton } from '../components/CmdButton.tsx'
import { Ruby } from '../components/Ruby.tsx'
import { Window } from '../components/Window.tsx'
import { OverScreen } from './OverScreen.tsx'
import { enterArea, type PlayProps } from './shared.ts'

export function AfterClearScreen({ save, ctx, dispatch, guard, fixedSeed }: PlayProps) {
  const mode = save.profile.display
  // いちばん最近クリアしたエリア（M3 のコンテンツでは森だけ）
  const areaId = save.progress.clearedAreaIds.at(-1)
  const area = areaId === undefined ? undefined : ctx.index.areaById.get(areaId)
  return (
    <OverScreen area={area} isBoss catalog={ctx.content.art}>
      <Window className="reward">
        <h1 className="qmodal-title ruby-lines">
          <Ruby text={say(AFTER_CLEAR.heading)} mode={mode} />
        </h1>
        <p className="rline ruby-lines text-center">
          <Ruby text={say(AFTER_CLEAR.body)} mode={mode} />
        </p>
        <p className="rline ruby-lines text-center msg-em">
          <Ruby text={say(AFTER_CLEAR.replayHint)} mode={mode} />
        </p>
      </Window>
      {area !== undefined ? (
        <CmdButton
          variant="primary"
          wide
          go
          onClick={guard(() => enterArea(dispatch, save, area.id, fixedSeed))}
        >
          <Ruby text={say(AFTER_CLEAR.again, { area: area.name })} mode={mode} />
        </CmdButton>
      ) : null}
      <CmdButton
        wide
        onClick={guard(() => dispatch({ type: 'navigate', route: 'map', now: Date.now() }))}
      >
        <Ruby text={say(AFTER_CLEAR.toMap)} mode={mode} />
      </CmdButton>
    </OverScreen>
  )
}
