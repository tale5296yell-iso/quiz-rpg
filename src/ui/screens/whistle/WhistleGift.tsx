// 母から呼び笛を受け取る一枚の窓（M20 の D7。1回目の笛。story.md 5章。M22 のプロローグで置き換える）。
// ［吹いてみる］で firstWhistle を送る（かけらは使わない）。閉じるボタンはない（ここで必ず笛をもらう）。

import type { DisplayMode } from '../../../game/types.ts'
import { say } from '../../../text/entry.ts'
import { WHISTLE } from '../../../text/screens.ts'
import { CmdButton } from '../../components/CmdButton.tsx'
import { Ruby } from '../../components/Ruby.tsx'
import { Window } from '../../components/Window.tsx'
import type { StoryUi } from '../../story/types.ts'
import { WhistleIcon } from './WhistleIcon.tsx'

export function WhistleGift({
  mode,
  story,
  onBlow,
}: {
  readonly mode: DisplayMode
  /** 物語を入れた版では、「もらった」ではなく「星が光っている」と思い出す形にする（M22 の D7） */
  readonly story: StoryUi | null
  readonly onBlow: () => void
}) {
  return (
    <div className="qmodal wh-gift">
      <Window className="qmodal-win wh-gift-win" role="dialog" ariaModal>
        <div className="wh-gift-icon">
          {story === null ? <WhistleIcon /> : <story.WhistleStar fill={1} />}
        </div>
        <h2 className="qmodal-title ruby-lines">
          <Ruby text={story?.giftText.title ?? say(WHISTLE.giftTitle)} mode={mode} />
        </h2>
        <p className="wh-gift-line ruby-lines">
          <Ruby text={story?.giftText.line ?? say(WHISTLE.giftLine)} mode={mode} />
        </p>
        <CmdButton variant="primary" go wide onClick={onBlow}>
          <Ruby text={say(WHISTLE.giftBlow)} mode={mode} />
        </CmdButton>
      </Window>
    </div>
  )
}
